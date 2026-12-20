// Pokémon GO Raid Bosses — Scriptable widget (medium)
// Loads https://leekduck.com/raid-bosses/ in a hidden web view so the site's own
// JavaScript runs and picks the "Ongoing" event, exactly like your browser does.
// Best on a MEDIUM widget (title + three columns, tier egg icons).
// Small = two compact columns (no title/eggs), Large = bigger text.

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

// Title + tier markers (label and egg shown beside the first boss of each regular tier)
const TITLE = "Current PoGo Raid Bosses";
const TITLE_SIZE = 13;
const TITLE_COLOR = "#B8FFFF";
const TITLE_LINE_COLOR = "#7FEAEA";
const TITLE_LINE_WIDTH = 178; // underline width; adjust if it doesn't match the title
const TIER_LABELS = { t5: "5★", mega: "Mega", t3: "3★", t1: "1★" };
const LABEL_COLOR = "#9AA0A6";

// Egg icons: tiny PNGs embedded as base64, so the widget needs no extra files
const EGGS = {
  t5: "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",
  mega: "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",
  t3: "iVBORw0KGgoAAAANSUhEUgAAADQAAAA8CAMAAAAe9Wm0AAABgFBMVEWtl1ytqJ/s56bY2dSxp2vFdCXg3S+6nxrfzKalXzWx08XZqWuyZSXUrXHqsqzWzrGsXR6wz7rzaBbYnFrQs4rgzqrc4dSrZDO1ilr/f3//uXTXt4Lg2lQAAP+jZ16xsaGztZ2uydP/qgD//wDi4dt/f29qtP+3KTOdtee25RnJdCThmSPlyWns6dUAf/8Aqv9/fwBVf6p/lKp///+xPhO9lSe2h1C4xLj/Pz/iawD6VEPav47u1RQAAAD09u7VuQXSxAT3x2/otAX004/p7OXt6tHy2qn289P12A705bLN2Mrxxwr2xlLvqwT5yjHGqAv2u1D10yzyyofz5ArW1gfwuC/Z49S6dxHBmA/Vty7atW3atU3Jhy68mQP////S1bPz1HfMlirOqSvRqU/u1VDTqWjXxnHoumrz5JPTxZHt50///3+2aQ7RuIzUxy/a4wTb5+Tt5m61ayi7iAzChxjZ1JG40sPRx1La1HD/AAC/v7/SnVDNy7D/fwD//7uttoz+JBKwAAAAgHRSTlP6HPUsC/v//5lZ+XLpnhRpF/kO+agilZudAgPl/wEPY+oaAwFqBQUIChOf/4XvBAMCDAwC46dmggRHan1vAP7///7//v39/v///v7//v///////f/////+///8/vz/A/78/v/+/vz9/f/+/wL+9P////78//v+/v//AQT+/gID/oC6oPMAAAXcSURBVHjafdYHQyI5FADgodl73Tvd3tv1fpcpDJlsxhEQBaVI7y4csIK6tr9+L8kMbb196qiQj/eSSTKR0FikEXq+SKlhGDSGZfkZ/O8abyN9YdYX3dwYFBMZYsODbr6OPiPXe4K5YUrm4YKXv4I+I09AlrGjOArI+PGYGkE33EBgQ2dIpwwBHatQGjWybUToEa4g1zpauBt50YLII1MHiVQy1jUXvH0HOkEeu+MEWkPYiRiDP13Q4At0P/3AzgMfrEciOrsYwgSgj5H1gXLQBULuvolENDtEKhwwNN2dTo+jk/QUjDDhRrNNxVE4kNE041l/4G30FCEoiN0aw0lTCYctK6yz6qA8+IStfn02ulmaojrrx6C0MISlYd4l2QiHtci8owT6Fs1WdRs53bGGM+mVcEWLLKBvBsiFPIYuhmzIAAlHw5QhqhsaqC3vyQClV6C4sTQWKy8ajeoMBVqtWA3ULNRkI1EcC22oNmGiPFMgFotlKpVKQ0wMQAsnHpYnmx0QqEzTKQ1Hd8OY9ynWwnoivBqZvzi5EAhBcdpwANLZLaPZrKgu0ArQaDQZTqz+9fwPhtJpDx5LY2XtScfnEEfvodZkMhHZEn1Kow1Zzw4IXHiaEdUy3vpBJRIN11MXkmBTCMhswKvcaPbOMKpwLFD2i1RrkEXyoCmCeUMdsmRHhSFmhIPikKrmQgsSeq3BWhNIo6M5SHTXHvKA7vf74wxF1tJeCf1TZ2VBc6qP1UVodHd3l00kbEQBKXGob6vxCgZiNsvGiym2Mgh1CsSaxQworDHCEKSqNO7DQLxrW0KRrEWpFoTxBkn0IDTbdYIjf5PV13iIpFfZomUVg0MRjQaDVpG3GjU7wWYyWYrMIskLKLi3N6yCOzt+f7CfyW+HokKnCqXKmktabBf3hkIYUNnqGFJUlXWqlGg8ljaqRa4+fPgg1I6IYDVqKy78ikAFQF4JVx3DGPzYaKcoELuAYIajQqIyK2GaLfaRCJ6IypZd165iG1VRAJUi81IAE1xkTfdZOAgMcdCQOSvXGjAnJBnmHWnv7dvhICLT4LBhrNmFBWxeGVMSPFRgDrR5ovp23U4FqNoX3Chq090CY5qxDalmWTCTSZEp2Jjr+xwVCSnu9I2IsxYjptnakMpWmc02MgEIOmKjnb09uFfKIBF0qQmbC0OxKemd1uVT1F2faBPZPbHfH/VBDpXHWUxkMhelea0sHkvE7SZQHRsLbtQxM0Fbwsx4pL+1hDFYrpAJ0IFoNmJU9VwYc9klPU4kNSKTgTqAUPtKFf1hryjnrLwZ83ckvZjXkmL3IYR/t9t157NVe7ABHdioN2PCekKLtJBn3SL1dpUPBiz85kCI6nimMzNz1evNwBaGnpFEIX9GqxMH/7Kow4qn5NxJpQ5lLZuZXq/3yMs2Sxwp5PMKK4GhA3dbbcJ8mFDVYaAooXzGXO7N9B4il7SOpgxIFecKHKv+nPVwmzdvNh0TKmQyy48aj35CT6WbtCdTu8z1FaAmPClwANPz7WyV0m2Vk1C+ZmYaq6VZ9ADKO0GLgHJ5xVZwF+FIheFww7ZWjM84YcWZV6XC/Asvf9R8RmulHFNilJRzgg3MAezXGHfjcYaSDBUuvUggdPL9aiqVy+f7S63LmhNilMvlLsZusxsHEzNrpct7/FHN0HX6z5St7IjH8/FkeXJyMjRZNjJm7EzpsuLA9J+5oKdPc6lcLhQSJhQ65hGahD8moX2mizOJUune8JEAPUGvf2XJciEnjo+Pjo7ZF6galHZVyqXuoeuL4RPLEkK+t6COjgDA5YjH8SeI46NcoVBIpVZ/QysXoweqJ09W3qRYiOanQhxCnJ6efjr0+TqbPz/44rwHHzLd8flOeRsnPtq/fL7NJXRxx8nyegUtvZnz+Q4P5zqdw48iOp3OxzlfZ24a3r/74Asd+3F6rpO6lOyYZJe5Xzanv0PXP/zfERuSofvTm1Ktdnu7PDOzfHt7K0nTL+GdlyPn8v8Aw/pIJQ3dc+4AAAAASUVORK5CYII=",
  t1: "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",
};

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
    tier: e.tier,
    isShadow: e.isShadow,
    marker: null,
  };
}

function eggImage(tier) {
  try {
    return EGGS[tier] ? Image.fromData(Data.fromBase64String(EGGS[tier])) : null;
  } catch (e) {
    return null;
  }
}

// Rough text-width estimates (Scriptable can't measure text), used for sizing only
function estLabelW(text, fontSize) {
  return [...text].reduce((sum, ch) => sum + (ch === "★" ? 1.0 : 0.62) * fontSize, 0);
}

// Fixed-size empty block: spacing that never stretches or squeezes
function fixed(parent, width, height) {
  const s = parent.addStack();
  s.size = new Size(Math.max(width, 0.5), Math.max(height, 0.5));
  return s;
}

const entries = await loadEntries();

const family = config.widgetFamily || "medium";
const isLarge = family === "large" || family === "extraLarge";
const compact = family === "small";
const numCols = compact ? 2 : 3;
const COL_GAP = 14;

const w = new ListWidget();
w.backgroundColor = new Color("#111318");
w.setPadding(8, 10, 8, 10);
w.spacing = 0;
w.refreshAfterDate = new Date(Date.now() + 6 * 60 * 60 * 1000); // a hint; iOS decides

// Centered title with an underline (skipped on the small widget)
let titleH = 0;
if (!compact) {
  const titleRow = w.addStack();
  titleRow.layoutHorizontally();
  titleRow.addSpacer();
  const tt = titleRow.addText(TITLE);
  tt.font = Font.heavySystemFont(TITLE_SIZE);
  tt.textColor = new Color(TITLE_COLOR);
  tt.lineLimit = 1;
  titleRow.addSpacer();
  w.addSpacer(2);

  const lineRow = w.addStack();
  lineRow.layoutHorizontally();
  lineRow.addSpacer();
  const line = lineRow.addStack();
  line.size = new Size(TITLE_LINE_WIDTH, 1.5);
  line.backgroundColor = new Color(TITLE_LINE_COLOR);
  line.cornerRadius = 1;
  lineRow.addSpacer();
  w.addSpacer(6);
  titleH = 28;
}

if (!entries) {
  const t = w.addText("Couldn't read raid list");
  t.font = Font.systemFont(11);
  t.textColor = Color.gray();
} else {
  const items = entries.map(toDisplay).sort((a, b) => a.sort - b.sort);

  // The first boss of each regular tier (5★, Mega, 3★, 1★) gets a label + egg.
  // This runs on whatever list was just loaded, so it follows the names around.
  if (!compact) {
    const seen = new Set();
    items.forEach((it) => {
      if (!it.isShadow && TIER_LABELS[it.tier] && !seen.has(it.tier)) {
        seen.add(it.tier);
        it.marker = it.tier;
      }
    });
  }

  const perCol = Math.ceil(items.length / numCols);
  const slices = [];
  for (let c = 0; c < numCols; c++) slices.push(items.slice(c * perCol, (c + 1) * perCol));

  const availH = (isLarge ? 322 : 142) - titleH - 3;
  const availW = compact ? 136 : 300;
  const maxSize = compact ? 10 : isLarge ? 14 : 11;

  const metricsFor = (size) => {
    const eggH = Math.round(size * 1.4);
    const eggW = Math.round(eggH * 0.87);
    const textH = Math.ceil(size * 1.3);
    const labelFont = Math.max(7, size - 2);
    const labelW = Math.ceil(estLabelW("Mega", labelFont)) + 3;
    const gap = size >= 10 ? 2 : 1; // tighter rows when the list is long
    return { size, eggH, eggW, textH, labelFont, labelW, gap, gutterW: labelW + 3 + eggW + 3 };
  };
  const rowHeight = (e, m) => (e.marker ? Math.max(m.eggH, m.textH) : m.textH);

  // One font size for every name: the biggest that fits the widget's height and width
  let size = maxSize;
  while (size > 7) {
    const m = metricsFor(size);
    const heights = slices.map((sl) => sl.reduce((a, e) => a + rowHeight(e, m) + m.gap, 0));
    const widths = slices.map(
      (sl) =>
        (sl.some((e) => e.marker) ? m.gutterW : 0) +
        Math.max(0, ...sl.map((e) => e.label.length)) * m.size * 0.55
    );
    const totalW = widths.reduce((a, b) => a + b, 0) + (numCols - 1) * COL_GAP;
    if (heights.every((h) => h <= availH) && totalW <= availW) break;
    size--;
  }
  const m = metricsFor(size);

  const row = w.addStack();
  row.layoutHorizontally();
  row.topAlignContent();

  for (let c = 0; c < numCols; c++) {
    const col = row.addStack();
    col.layoutVertically();
    const slice = slices[c];
    // Only columns that contain a tier marker get the label/egg gutter, so names line up
    const gutter = slice.some((e) => e.marker);

    slice.forEach((e) => {
      const r = col.addStack();
      r.layoutHorizontally();
      r.centerAlignContent();
      fixed(r, 1, rowHeight(e, m)); // keeps every row the same height

      if (gutter) {
        if (e.marker) {
          const lab = TIER_LABELS[e.marker];
          const pad = m.labelW - (estLabelW(lab, m.labelFont) + 3);
          if (pad > 0) fixed(r, pad, 1); // right-aligns the label against the egg
          const lt = r.addText(lab);
          lt.font = Font.mediumSystemFont(m.labelFont);
          lt.textColor = new Color(LABEL_COLOR);
          lt.lineLimit = 1;
          fixed(r, 3 + 3, 1);
          const img = eggImage(e.marker);
          if (img) {
            // the egg sits in a fixed-size box so it can't change the row's size
            const box = r.addStack();
            box.size = new Size(m.eggW, m.eggH);
            const im = box.addImage(img);
            im.imageSize = new Size(m.eggW, m.eggH);
          } else {
            fixed(r, m.eggW, 1);
          }
          fixed(r, 3, 1);
        } else {
          fixed(r, m.gutterW, 1);
        }
      }

      // No auto-shrinking: every name is drawn at exactly the same size
      const t = r.addText(e.label);
      t.font = Font.semiboldSystemFont(size);
      t.textColor = new Color(e.color);
      t.lineLimit = 1;
      fixed(col, 1, m.gap);
    });
    if (c < numCols - 1) fixed(row, COL_GAP, 1);
  }
}

w.addSpacer(); // pins everything to the top, like your mockup

if (!config.runsInWidget) await w.presentMedium(); // preview when run in the app
Script.setWidget(w);
Script.complete();
