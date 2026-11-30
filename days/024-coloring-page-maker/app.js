// Coloring Page Maker: Day 24 of Ship 100.
// Pick a theme, pick a picture, print it with its word underneath. Or colour it on screen first.
// No network calls: all line art is in drawings.js.
import { THEMES } from "./drawings.js";

const $ = (s, el = document) => el.querySelector(s);
const SVGNS = "http://www.w3.org/2000/svg";

const COLORS = [
  ["red", "#ef4444"], ["orange", "#f97316"], ["yellow", "#facc15"], ["green", "#22c55e"],
  ["light blue", "#38bdf8"], ["blue", "#2563eb"], ["purple", "#a855f7"], ["pink", "#f472b6"],
  ["brown", "#92400e"], ["grey", "#9ca3af"], ["black", "#1f2937"], ["eraser", "#ffffff"],
];

const store = {
  get(k, d) { try { const v = localStorage.getItem("cpm:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("cpm:" + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

const state = {
  theme: THEMES[0].id,
  index: 0,
  wordCase: store.get("case", "lower"),     // lower | upper | title
  letters: store.get("letters", "outline"), // solid | outline | dotted
  perSheet: store.get("perSheet", 1),
  nameLine: store.get("nameLine", true),
  color: COLORS[0][1],
  fills: {}, // "theme/word" -> { regionIndex: colour }, kept in memory for this visit only
};

// Restore from a shared link like #space/rocket
(function readHash() {
  const [t, w] = decodeURIComponent(location.hash.slice(1)).split("/");
  const theme = THEMES.find((x) => x.id === t);
  if (!theme) return;
  state.theme = theme.id;
  const i = theme.items.findIndex((x) => x.word === w);
  state.index = i >= 0 ? i : 0;
})();

const themeOf = () => THEMES.find((t) => t.id === state.theme);
const itemOf = () => themeOf().items[state.index];
const key = (theme, item) => `${theme.id}/${item.word}`;

function shownWord(word) {
  if (state.wordCase === "upper") return word.toUpperCase();
  if (state.wordCase === "title") return word.replace(/\b\w/g, (c) => c.toUpperCase());
  return word;
}

// One page as an SVG string: the drawing on top, the word underneath.
function pageSVG(item, { withWord = true, label = true } = {}) {
  const word = shownWord(item.word);
  const size = Math.min(46, Math.round(300 / Math.max(word.length, 3)));
  const text = withWord
    ? `<text class="word ${state.letters}" x="100" y="246" font-size="${size}" text-anchor="middle">${word}</text>`
    : "";
  const h = withWord ? 262 : 200;
  const aria = label ? `role="img" aria-label="Coloring page: ${item.word}"` : `aria-hidden="true"`;
  return `<svg xmlns="${SVGNS}" viewBox="0 0 200 ${h}" ${aria}><g class="art">${item.svg}</g>${text}</svg>`;
}

/* ---------- theme tabs ---------- */
function renderTabs() {
  const tabs = $("#themes");
  tabs.innerHTML = "";
  for (const t of THEMES) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tab";
    b.setAttribute("aria-pressed", String(t.id === state.theme));
    b.innerHTML = `<span class="tabart" aria-hidden="true">${pageSVG(t.items[0], { withWord: false, label: false })}</span>${t.name}`;
    b.addEventListener("click", () => { state.theme = t.id; state.index = 0; renderAll(); });
    tabs.append(b);
  }
}

/* ---------- thumbnails ---------- */
function renderThumbs() {
  const grid = $("#thumbs");
  grid.innerHTML = "";
  themeOf().items.forEach((item, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "thumb";
    b.setAttribute("aria-pressed", String(i === state.index));
    b.innerHTML = `${pageSVG(item, { withWord: false, label: false })}<span>${shownWord(item.word)}</span>`;
    b.addEventListener("click", () => { state.index = i; renderPreview(); markThumbs(); syncHash(); });
    grid.append(b);
  });
}
function markThumbs() {
  [...$("#thumbs").children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === state.index)));
}

/* ---------- big preview you can colour ---------- */
function paint(root, fills) {
  root.querySelectorAll(".r").forEach((el, i) => { if (fills[i]) el.style.fill = fills[i]; });
}

function renderPreview() {
  const theme = themeOf(), item = itemOf();
  const box = $("#preview");
  box.innerHTML = pageSVG(item);
  paint(box, state.fills[key(theme, item)] || {});
  $("#count").textContent = `${state.index + 1} of ${theme.items.length}`;
  $("#printOne").textContent = `Print “${shownWord(item.word)}”`;
  $("#printTheme").textContent = `Print all ${theme.name.toLowerCase()} (${theme.items.length})`;
}

$("#preview").addEventListener("click", (e) => {
  const el = e.target.closest(".r");
  if (!el) return;
  const i = [...$("#preview").querySelectorAll(".r")].indexOf(el);
  const k = key(themeOf(), itemOf());
  state.fills[k] ||= {};
  if (state.color === "#ffffff") { delete state.fills[k][i]; el.style.fill = ""; }
  else { state.fills[k][i] = state.color; el.style.fill = state.color; }
});

function renderPalette() {
  const pal = $("#palette");
  pal.innerHTML = "";
  for (const [name, hex] of COLORS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch" + (name === "eraser" ? " eraser" : "");
    b.style.setProperty("--c", hex);
    b.setAttribute("aria-label", name);
    b.title = name;
    b.setAttribute("aria-pressed", String(hex === state.color));
    b.addEventListener("click", () => {
      state.color = hex;
      [...pal.children].forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    });
    pal.append(b);
  }
}

$("#clear").addEventListener("click", () => {
  delete state.fills[key(themeOf(), itemOf())];
  renderPreview();
});
$("#prev").addEventListener("click", () => step(-1));
$("#next").addEventListener("click", () => step(1));
function step(d) {
  const n = themeOf().items.length;
  state.index = (state.index + d + n) % n;
  renderPreview(); markThumbs(); syncHash();
}
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input, select, textarea")) return;
  if (e.key === "ArrowLeft") step(-1);
  if (e.key === "ArrowRight") step(1);
});

/* ---------- options ---------- */
function bindRadio(name, prop, parse = (v) => v) {
  document.querySelectorAll(`input[name="${name}"]`).forEach((inp) => {
    inp.checked = String(state[prop]) === inp.value;
    inp.addEventListener("change", () => {
      state[prop] = parse(inp.value);
      store.set(name, state[prop]);
      renderThumbs(); renderPreview();
    });
  });
}
bindRadio("case", "wordCase");
bindRadio("letters", "letters");
bindRadio("perSheet", "perSheet", Number);
const nameBox = $("#nameLine");
nameBox.checked = state.nameLine;
nameBox.addEventListener("change", () => { state.nameLine = nameBox.checked; store.set("nameLine", state.nameLine); });

/* ---------- printing ---------- */
function buildPrint(items, { colored = false } = {}) {
  const out = $("#print");
  out.innerHTML = "";
  const per = state.perSheet;
  for (let i = 0; i < items.length; i += per) {
    const sheet = document.createElement("div");
    sheet.className = `sheet per${per}`;
    for (const item of items.slice(i, i + per)) {
      const cell = document.createElement("div");
      cell.className = "cell";
      if (state.nameLine) cell.innerHTML = `<div class="name">Name: <span></span></div>`;
      cell.insertAdjacentHTML("beforeend", pageSVG(item));
      if (colored) paint(cell, state.fills[key(themeOf(), item)] || {});
      sheet.append(cell);
    }
    out.append(sheet);
  }
}
function doPrint(items, opts) {
  buildPrint(items, opts);
  window.print();
}
$("#printOne").addEventListener("click", () => doPrint([itemOf()]));
$("#printTheme").addEventListener("click", () => doPrint(themeOf().items));
$("#printMine").addEventListener("click", () => doPrint([itemOf()], { colored: true }));
window.addEventListener("afterprint", () => { $("#print").innerHTML = ""; });

/* ---------- glue ---------- */
function syncHash() {
  history.replaceState(null, "", `#${state.theme}/${encodeURIComponent(itemOf().word)}`);
}
function renderAll() {
  renderTabs(); renderThumbs(); renderPreview(); syncHash();
}
renderPalette();
renderAll();
