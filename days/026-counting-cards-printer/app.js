// Counting Cards Printer: Day 26 of Ship 100.
// Plain ES module, no build step. Settings are remembered in localStorage (try/catch).

const NUMBERS = [
  null,
  ["one", "एक", "ek"], ["two", "दो", "do"], ["three", "तीन", "teen"], ["four", "चार", "chaar"],
  ["five", "पाँच", "paanch"], ["six", "छह", "chhah"], ["seven", "सात", "saat"], ["eight", "आठ", "aath"],
  ["nine", "नौ", "nau"], ["ten", "दस", "das"], ["eleven", "ग्यारह", "gyaarah"], ["twelve", "बारह", "baarah"],
  ["thirteen", "तेरह", "terah"], ["fourteen", "चौदह", "chaudah"], ["fifteen", "पंद्रह", "pandrah"],
  ["sixteen", "सोलह", "solah"], ["seventeen", "सत्रह", "satrah"], ["eighteen", "अठारह", "athaarah"],
  ["nineteen", "उन्नीस", "unnees"], ["twenty", "बीस", "bees"],
];
const DEVA = "०१२३४५६७८९";
const deva = (n) => String(n).split("").map((d) => DEVA[d]).join("");

// Pictures: original simple shapes, viewBox 0 0 100 100. `c` is the fill colour.
// Each draws with fill="F" which is swapped for the colour or white (outline mode).
const PICS = {
  star:   { name: "Stars",   c: "#f5b301", one: "star", many: "stars",
    svg: `<path d="M50 6l13 28 30 3-23 20 7 30-27-16-27 16 7-30L7 37l30-3z" fill="F"/>` },
  apple:  { name: "Apples",  c: "#e0402e", one: "apple", many: "apples",
    svg: `<path d="M50 30c-8-8-36-10-36 22 0 22 16 42 28 42 4 0 5-2 8-2s4 2 8 2c12 0 28-20 28-42 0-32-28-30-36-22z" fill="F"/>
          <path d="M50 30c0-8 2-16 8-22" fill="none"/><path d="M54 18c6-10 20-10 24-6-4 8-16 10-24 6z" fill="#4caf50" class="leaf"/>` },
  ball:   { name: "Balls",   c: "#2f7df6", one: "ball", many: "balls",
    svg: `<circle cx="50" cy="50" r="40" fill="F"/><path d="M10 50h80M50 10c-16 12-16 68 0 80M50 10c16 12 16 68 0 80" fill="none"/>` },
  flower: { name: "Flowers", c: "#d94fa3", one: "flower", many: "flowers",
    svg: `<circle cx="50" cy="24" r="17" fill="F"/><circle cx="75" cy="42" r="17" fill="F"/><circle cx="66" cy="72" r="17" fill="F"/>
          <circle cx="34" cy="72" r="17" fill="F"/><circle cx="25" cy="42" r="17" fill="F"/><circle cx="50" cy="50" r="13" fill="#ffd23f" class="mid"/>` },
  fish:   { name: "Fish",    c: "#ff8a1f", one: "fish", many: "fish",
    svg: `<path d="M10 50c14-24 50-30 70 0-20 30-56 24-70 0z" fill="F"/><path d="M78 50l16-18v36z" fill="F"/>
          <circle cx="30" cy="45" r="4" fill="#1b1b18" class="eye"/>` },
  duck:   { name: "Ducks",   c: "#f2c230", one: "duck", many: "ducks",
    svg: `<path d="M14 62c0 18 18 28 40 28s34-12 34-30c-10 6-22 6-30 0 6-6 8-12 8-20 0-12-10-22-22-22S22 28 22 40c0 8 4 14 8 18-6 2-12 4-16 4z" fill="F"/>
          <path d="M22 40l-14 4 14 6z" fill="#ff8a1f" class="beak"/><circle cx="36" cy="36" r="4" fill="#1b1b18" class="eye"/>` },
};
const MIX = "mix";
const ORDER = ["star", "apple", "ball", "flower", "fish", "duck"];

const $ = (s) => document.querySelector(s);
const els = {
  from: $("#from"), to: $("#to"), per: $("#per"), paper: $("#paper"), pics: $("#pics"),
  showNum: $("#showNum"), showEn: $("#showEn"), showHi: $("#showHi"), showTr: $("#showTr"),
  showDeva: $("#showDeva"), outline: $("#outline"), sheets: $("#sheets"), summary: $("#summary"),
  pageSize: $("#pagesize"),
};

const KEY = "ship100.countingcards";
const defaults = { from: 1, to: 10, per: 4, paper: guessPaper(), pic: MIX, showNum: true, showEn: true,
  showHi: true, showTr: true, showDeva: false, outline: false };
let state = { ...defaults };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* ignore */ }
// Optional link settings, e.g. ?from=11&to=20&per=2&pic=star&outline=1
for (const [k, v] of new URLSearchParams(location.search)) {
  if (!(k in defaults)) continue;
  state[k] = typeof defaults[k] === "boolean" ? v === "1" || v === "true" : typeof defaults[k] === "number" ? +v : v;
}

function guessPaper() {
  const l = (navigator.language || "").toLowerCase();
  return /-(us|ca|mx|ph)$/.test(l) ? "Letter" : "A4";
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ } }

function picFor(n) { return state.pic === MIX ? ORDER[(n - 1) % ORDER.length] : state.pic; }

function iconSVG(key, outline, label = "") {
  const p = PICS[key];
  let body = p.svg.replaceAll('fill="F"', `fill="${outline ? "#fff" : p.c}"`);
  if (outline) body = body.replace(/fill="#(?!fff"|1b1b18")[0-9a-f]{3,6}"/gi, 'fill="#fff"');
  const aria = label ? `role="img" aria-label="${label}"` : `aria-hidden="true"`;
  return `<svg viewBox="0 0 100 100" ${aria}><g stroke="#1b1b18" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
}

// Rows of five, a wider gap after each ten, so kids can count in fives and tens.
function cardHTML(n) {
  const key = picFor(n);
  const p = PICS[key];
  const [en, hi, tr] = NUMBERS[n];
  const rows = Math.ceil(n / 5);
  const cols = Math.min(n, 5);
  let dots = "";
  for (let r = 0; r < rows; r++) {
    const inRow = Math.min(5, n - r * 5);
    let cells = "";
    for (let i = 0; i < cols; i++) cells += `<span class="cell">${i < inRow ? iconSVG(key, state.outline) : ""}</span>`;
    dots += `<div class="prow${r === 2 ? " gap" : ""}">${cells}</div>`;
  }
  const label = `${n} ${n === 1 ? p.one : p.many}`;
  const words = [
    state.showEn ? `<div class="en">${en}</div>` : "",
    state.showHi ? `<div class="hi" lang="hi">${hi}</div>` : "",
    state.showTr ? `<div class="tr">${tr}</div>` : "",
  ].join("");
  const nums = [
    state.showNum ? `<span class="num">${n}</span>` : "",
    state.showDeva ? `<span class="num deva" lang="hi">${deva(n)}</span>` : "",
  ].join("");
  return `<article class="cc" aria-label="Card ${n}: ${label}">
    <div class="art" style="--rows:${rows};--cols:${cols};--extra:${rows > 2 ? 0.3 : 0}" role="img" aria-label="${label}">${dots}</div>
    ${nums || words ? `<div class="text">${nums ? `<div class="nums">${nums}</div>` : ""}${words}</div>` : ""}
  </article>`;
}

function render() {
  const nums = [];
  for (let n = state.from; n <= state.to; n++) nums.push(n);
  const per = state.per;
  let html = "";
  for (let i = 0; i < nums.length; i += per) {
    const slice = nums.slice(i, i + per);
    let cells = slice.map(cardHTML).join("");
    for (let k = slice.length; k < per; k++) cells += `<div class="cc empty" aria-hidden="true"></div>`;
    html += `<section class="sheet per${per} ${state.paper}" aria-label="Page ${i / per + 1}">${cells}</section>`;
  }
  els.sheets.innerHTML = html;
  const pages = Math.ceil(nums.length / per);
  els.summary.textContent = `${nums.length} card${nums.length === 1 ? "" : "s"} on ${pages} page${pages === 1 ? "" : "s"}`;
  els.pageSize.textContent = `@page { size: ${state.paper === "Letter" ? "letter" : "A4"}; margin: 10mm; }`;
  save();
}

function syncForm() {
  els.from.value = state.from; els.to.value = state.to; els.per.value = state.per; els.paper.value = state.paper;
  for (const k of ["showNum", "showEn", "showHi", "showTr", "showDeva", "outline"]) els[k].checked = state[k];
  for (const b of els.pics.querySelectorAll("button")) b.setAttribute("aria-checked", String(b.dataset.pic === state.pic));
}

function init() {
  for (let n = 1; n <= 20; n++) {
    els.from.add(new Option(n, n));
    els.to.add(new Option(n, n));
  }
  const choices = [[MIX, "Mixed"], ...ORDER.map((k) => [k, PICS[k].name])];
  els.pics.innerHTML = choices.map(([k, name]) => {
    const art = k === MIX
      ? `<span class="mixart">${["star", "apple", "fish"].map((x) => iconSVG(x, false)).join("")}</span>`
      : iconSVG(k, false);
    return `<button type="button" role="radio" data-pic="${k}" aria-checked="false">${art}<span>${name}</span></button>`;
  }).join("");
  if (!PICS[state.pic] && state.pic !== MIX) state.pic = MIX;
  state.from = clamp(+state.from || 1); state.to = clamp(+state.to || 10);
  if (![1, 2, 4, 6].includes(+state.per)) state.per = 4;
  state.per = +state.per;

  els.pics.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-pic]");
    if (!b) return;
    state.pic = b.dataset.pic; syncForm(); render();
  });
  els.pics.addEventListener("keydown", (e) => {
    const btns = [...els.pics.querySelectorAll("button")];
    const i = btns.indexOf(document.activeElement);
    if (i < 0) return;
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const nb = btns[(i + d + btns.length) % btns.length];
    nb.focus(); nb.click();
  });
  els.from.addEventListener("change", () => {
    state.from = +els.from.value; if (state.to < state.from) state.to = state.from; syncForm(); render();
  });
  els.to.addEventListener("change", () => {
    state.to = +els.to.value; if (state.from > state.to) state.from = state.to; syncForm(); render();
  });
  els.per.addEventListener("change", () => { state.per = +els.per.value; render(); });
  els.paper.addEventListener("change", () => { state.paper = els.paper.value; render(); });
  for (const k of ["showNum", "showEn", "showHi", "showTr", "showDeva", "outline"]) {
    els[k].addEventListener("change", () => { state[k] = els[k].checked; render(); });
  }
  $("#print").addEventListener("click", () => window.print());
  syncForm();
  render();
}
const clamp = (n) => Math.min(20, Math.max(1, Math.round(n)));

init();
