// Pokémon GO Raid Bosses — Scriptable widget (medium)
// Loads https://leekduck.com/raid-bosses/ in a hidden web view so the site's own
// JavaScript runs and picks the "Ongoing" event, exactly like your browser does.
// Best on a MEDIUM widget (three columns). Small = two columns, Large = bigger text.

const PAGE_URL = "https://leekduck.com/raid-bosses/";
const CACHE_MINUTES = 720; // widget re-uses the last good list for this long (12 hours)

// Colors: 5★ = red, Mega = green, 3★ = yellow, 1★ = blue
// Shadow raids are purple, shaded by tier: 5★ darkest, middle tier medium, 1★ lightest
const COLORS = {
  shadowT5: "#8A3FFC",
  shadowMid: "#B784FF",
  shadowT1: "#E6D8FF",
  t5: "#FF6B6B",
  mega: "#6EE7A8",
  t3: "#FFC857",
  t1: "#8EC5FF",
};
const FALLBACK_COLOR = "#E6E6E6";
const RANK = { t5: 0, mega: 1, t3: 2, t1: 3 };

const TYPES = [
  "Normal", "Fire", "Water", "Electric", "Grass", "Ice", "Fighting", "Poison",
  "Ground", "Flying", "Psychic", "Bug", "Rock", "Ghost", "Dragon", "Dark",
  "Steel", "Fairy",
];
const TYPE_RE = new RegExp(TYPES.join("|"), "g");
const HEADING_RE = /^(?:(\d)-Star|Mega|Primal|Elite|Shadow)\s+Raids?\b/i;
const CP_RE = /^CP\b/i;

// JavaScript that runs INSIDE the web view: collects the page's visible text,
// one text node per line, in its original capitalization.
function buildExtractJS(filterVisible) {
  return `(function () {
    var filterVisible = ${filterVisible};
    var out = [];
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) {
      var t = n.textContent.replace(/\\s+/g, " ").trim();
      if (!t) continue;
      var el = n.parentElement;
      if (!el) continue;
      if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName)) continue;
      if (filterVisible) {
        if (el.getClientRects().length === 0) continue;
        if (getComputedStyle(el).visibility === "hidden") continue;
      }
      out.push(t);
    }
    return out.join("\\n");
  })()`;
}

function textToLines(text) {
  return String(text || "")
    .split("\n")
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

// Plain-HTML fallback (no JavaScript): may show a stale event, last resort only.
function htmlToLines(html) {
  return textToLines(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, "\n")
      .replace(/<style[\s\S]*?<\/style>/gi, "\n")
      .replace(/<!--[\s\S]*?-->/g, "\n")
      .replace(/<[^>]+>/g, "\n")
      .replace(/&nbsp;/g, " ")
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/&eacute;/g, "é")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
  );
}

function isTypeLine(s) {
  return s.replace(TYPE_RE, "").trim() === "";
}

// Every boss on the page is "name, type(s), CP range(s), weather".
// So: find the first "CP ..." line, step back over the type line(s), and the
// line above that is the boss name. The section heading gives the tier.
function parseRaids(lines) {
  const out = [];
  const seen = new Set();
  let tier = "t1";

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const h = line.match(HEADING_RE);
    if (h) {
      const word = line.toLowerCase();
      if (h[1]) tier = "t" + h[1];
      else if (word.startsWith("mega")) tier = "mega";
      else if (word.startsWith("primal")) tier = "primal";
      else if (word.startsWith("elite")) tier = "elite";
      continue; // "Shadow Raids" heading: tier comes from the next heading
    }

    if (!CP_RE.test(line)) continue;
    if (i > 0 && CP_RE.test(lines[i - 1])) continue; // 2nd CP line of same boss

    let j = i - 1;
    while (j >= 0 && isTypeLine(lines[j])) j--;
    const name = lines[j];
    if (!name || name.length > 40) continue;
    if (!/[A-Za-z]/.test(name) || CP_RE.test(name) || HEADING_RE.test(name)) continue;

    const isShadow = /^Shadow\b/i.test(name);
    const key = `${isShadow}|${tier}|${name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name, tier, isShadow });
  }
  return out;
}

// ---- widget ----

const fm = FileManager.local();
const cachePath = fm.joinPath(fm.cacheDirectory(), "raid-bosses-v3-cache.json");
const sleep = (ms) => new Promise((res) => Timer.schedule(ms, false, () => res()));

function readCache() {
  try {
    if (fm.fileExists(cachePath)) return JSON.parse(fm.readString(cachePath));
  } catch (e) {}
  return null;
}

// Loads the page like a browser, waits for the page's JavaScript to finish
// swapping in the ongoing event, and returns the visible text lines.
async function loadRenderedLines() {
  const wv = new WebView();
  await wv.loadURL(PAGE_URL);

  const started = Date.now();
  let filterVisible = true;
  let last = "";
  let stable = 0;
  let lines = [];

  while (Date.now() - started < 14000) {
    let text = "";
    try {
      text = await wv.evaluateJavaScript(buildExtractJS(filterVisible));
    } catch (e) {
      console.error("evaluateJavaScript: " + e);
    }
    text = typeof text === "string" ? text : "";
    const hasBosses = /^CP\b/m.test(text);

    // Nothing found after a few seconds: maybe layout info isn't available
    // in this web view, so try again without the visibility filter.
    if (!hasBosses && filterVisible && Date.now() - started > 5000) filterVisible = false;

    if (hasBosses && text === last) stable++;
    else stable = 0;
    last = text;
    lines = textToLines(text);

    // Done once the page text has stopped changing (and it's had a moment to update)
    if (stable >= 3 && Date.now() - started > 3500) break;
    await sleep(700);
  }
  return lines;
}

async function loadEntries() {
  const cached = readCache();
  const ageMin = cached ? (Date.now() - cached.time) / 60000 : Infinity;
  if (config.runsInWidget && ageMin < CACHE_MINUTES) return cached.entries;

  let entries = [];
  try {
    const lines = await loadRenderedLines();
    entries = parseRaids(lines);
    console.log(`Rendered page: ${lines.length} text lines, ${entries.length} bosses`);
    console.log(entries.map((e) => `${e.tier}${e.isShadow ? " (shadow)" : ""}: ${e.name}`).join("\n"));
    if (entries.length === 0) console.log("First lines:\n" + lines.slice(0, 80).join("\n"));
  } catch (e) {
    console.error(String(e));
  }
  if (entries.length) {
    fm.writeString(cachePath, JSON.stringify({ time: Date.now(), entries }));
    return entries;
  }

  if (cached) return cached.entries; // last good list

  try {
    // Last resort: plain HTML. This can show a stale event's 5-star/Mega bosses.
    const req = new Request(PAGE_URL);
    req.timeoutInterval = 15;
    const lines = htmlToLines(await req.loadString());
    entries = parseRaids(lines);
    console.log(`Plain HTML fallback: ${entries.length} bosses`);
  } catch (e) {
    console.error(String(e));
  }
  return entries.length ? entries : null;
}

function shadowColor(tier) {
  if (tier === "t5") return COLORS.shadowT5; // darkest
  if (tier === "t1") return COLORS.shadowT1; // lightest
  return COLORS.shadowMid; // middle tier (whatever the page calls it)
}

function toDisplay(e) {
  return {
    // Purple already means "Shadow", so the prefix is dropped to save space
    label: e.isShadow ? e.name.replace(/^shadow\s+/i, "") : e.name,
    color: e.isShadow ? shadowColor(e.tier) : COLORS[e.tier] || FALLBACK_COLOR,
    sort: (e.isShadow ? 10 : 0) + (RANK[e.tier] ?? 9),
  };
}

const entries = await loadEntries();

const family = config.widgetFamily || "medium";
const isLarge = family === "large" || family === "extraLarge";
const numCols = family === "small" ? 2 : 3;

const w = new ListWidget();
w.backgroundColor = new Color("#111318");
w.setPadding(8, 10, 8, 10);
w.refreshAfterDate = new Date(Date.now() + 6 * 60 * 60 * 1000); // a hint; iOS decides

if (!entries) {
  const t = w.addText("Couldn't read raid list");
  t.font = Font.systemFont(11);
  t.textColor = Color.gray();
} else {
  const items = entries.map(toDisplay).sort((a, b) => a.sort - b.sort);
  const perCol = Math.ceil(items.length / numCols);
  const availH = isLarge ? 300 : 136;
  const maxSize = family === "small" ? 10 : isLarge ? 14 : 11;
  const size = Math.max(7, Math.min(maxSize, Math.floor(availH / perCol / 1.3)));

  const row = w.addStack();
  row.layoutHorizontally();
  row.topAlignContent();

  for (let c = 0; c < numCols; c++) {
    const col = row.addStack();
    col.layoutVertically();
    items.slice(c * perCol, (c + 1) * perCol).forEach((e) => {
      const t = col.addText(e.label);
      t.font = Font.semiboldSystemFont(size);
      t.textColor = new Color(e.color);
      t.lineLimit = 1;
      t.minimumScaleFactor = 0.6;
      col.addSpacer(1);
    });
    if (c < numCols - 1) row.addSpacer(10);
  }
}

if (!config.runsInWidget) await w.presentMedium(); // preview when run in the app
Script.setWidget(w);
Script.complete();
