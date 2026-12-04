// Sight-Word Bingo: Day 28 of Ship 100.
// Plain ES module, no build step. Settings are remembered in localStorage (try/catch).
// Cards come from a seeded shuffle, so the same game code + settings always rebuilds the same
// cards. That's what lets the caller check "card 7" without anything being saved anywhere.

// Dolch sight words (Edward Dolch, 1936/1948; public domain).
const LISTS = {
  pk: { name: "Pre-K", words: `a and away big blue can come down find for funny go help here I in is it jump little look
    make me my not one play red run said see the three to two up we where yellow you` },
  k: { name: "Kindergarten", words: `all am are at ate be black brown but came did do eat four get good have he into like must
    new no now on our out please pretty ran ride saw say she so soon that there they this too under want was well went what
    white who will with yes` },
};
const split = (s) => s.split(/[\s,;]+/).map((w) => w.trim()).filter(Boolean);
LISTS.pk.words = split(LISTS.pk.words);
LISTS.k.words = split(LISTS.k.words);

const HEADER_COLORS = ["#e0402e", "#f29a1f", "#2fa84f", "#2f7df6", "#9b4fd9"];

const $ = (s) => document.querySelector(s);
const els = {
  list: $("#list"), size: $("#size"), count: $("#count"), game: $("#game"), custom: $("#custom"),
  customWrap: $("#customWrap"), per: $("#per"), paper: $("#paper"), color: $("#color"), err: $("#err"),
  print: $("#print"), openCaller: $("#openCaller"), newGame: $("#newGame"), summary: $("#summary"),
  sheets: $("#sheets"), pageSize: $("#pagesize"),
  caller: $("#caller"), closeCaller: $("#closeCaller"), bigWord: $("#bigWord"), next: $("#next"),
  again: $("#again"), speak: $("#speak"), spell: $("#spell"), called: $("#called"), callCount: $("#callCount"),
  checkForm: $("#checkForm"), checkNum: $("#checkNum"), checkOut: $("#checkOut"), restart: $("#restart"),
  noVoice: $("#noVoice"),
};

// ---------- settings ----------
const KEY = "ship100.sightwordbingo";
const randomCode = () => String(1000 + Math.floor(Math.random() * 9000));
const defaults = { list: "pk", size: 3, count: 12, game: randomCode(), custom: "", per: 1, paper: guessPaper(),
  color: true, speak: true, spell: false };
let state = { ...defaults };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* ignore */ }
// Link settings win, e.g. ?list=k&size=4&count=20&game=4821 (so the caller on a phone matches printed cards).
for (const [k, v] of new URLSearchParams(location.search)) {
  if (!(k in defaults) || k === "custom") continue;
  state[k] = typeof defaults[k] === "boolean" ? v === "1" || v === "true" : typeof defaults[k] === "number" ? +v : v;
}
sanitize();

function guessPaper() {
  const l = (navigator.language || "").toLowerCase();
  return /-(us|ca|mx|ph)$/.test(l) ? "Letter" : "A4";
}
function sanitize() {
  if (!["pk", "k", "both", "custom"].includes(state.list)) state.list = "pk";
  if (![3, 4, 5].includes(state.size)) state.size = 3;
  state.count = Math.min(40, Math.max(1, Math.round(state.count) || 12));
  state.game = String(state.game).replace(/\D/g, "").slice(0, 6) || randomCode();
  if (![1, 2].includes(state.per)) state.per = 1;
  if (!["A4", "Letter"].includes(state.paper)) state.paper = "A4";
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: fine */ }
  const q = new URLSearchParams({ list: state.list, size: state.size, count: state.count, game: state.game });
  history.replaceState(null, "", `?${q}`);
}

// ---------- words ----------
function pool() {
  let words;
  if (state.list === "custom") words = split(state.custom);
  else if (state.list === "both") words = [...LISTS.pk.words, ...LISTS.k.words];
  else words = LISTS[state.list].words;
  const seen = new Set();
  return words.filter((w) => {
    const key = w.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map((w) => (w.length > 14 ? w.slice(0, 14) : w));
}
const cellsNeeded = (size) => size * size - (size === 5 ? 1 : 0);

// ---------- seeded shuffle ----------
function hash(str) { // FNV-1a, 32-bit
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Builds cards 1..n. Card k only depends on cards before it, so the checker can rebuild any card.
// Each card gets a different set of words when the list is big enough (tries 60 reshuffles, then accepts).
function makeCards(n, words = pool(), size = state.size) {
  const need = cellsNeeded(size);
  const listKey = state.list === "custom" ? `c:${words.join(",").toLowerCase()}` : state.list;
  const seen = new Set();
  const cards = [];
  for (let k = 1; k <= n; k++) {
    let pick;
    for (let attempt = 0; attempt < 60; attempt++) {
      const rnd = mulberry32(hash(`${state.game}|${listKey}|${size}|${k}|${attempt}`));
      pick = shuffle(words, rnd).slice(0, need);
      const sig = pick.map((w) => w.toLowerCase()).sort().join(" ");
      if (!seen.has(sig) || attempt === 59) { seen.add(sig); break; }
    }
    if (size === 5) pick.splice(12, 0, null); // free middle
    cards.push(pick);
  }
  return cards;
}

// ---------- form ----------
function fillForm() {
  els.list.value = state.list; els.size.value = String(state.size); els.count.value = String(state.count);
  els.game.value = state.game; els.custom.value = state.custom; els.per.value = String(state.per);
  els.paper.value = state.paper; els.color.checked = state.color; els.speak.checked = state.speak;
  els.spell.checked = state.spell;
}
function readForm() {
  state.list = els.list.value; state.size = +els.size.value; state.count = +els.count.value;
  state.game = els.game.value; state.custom = els.custom.value; state.per = +els.per.value;
  state.paper = els.paper.value; state.color = els.color.checked;
  sanitize();
}

function problem(words) {
  const need = cellsNeeded(state.size);
  if (words.length < need) {
    return `A ${state.size} × ${state.size} card needs ${need} different words; this list has ${words.length}. Add more words or pick a smaller card.`;
  }
  return "";
}

// ---------- cards ----------
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const STAR = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6l13 28 30 3-23 20 7 30-27-16-27 16 7-30L7 37l30-3z" fill="#f5b301"/></svg>`;

function cardHTML(words, k) {
  const size = Math.sqrt(words.length);
  const title = "BINGO".split("").map((ch, i) =>
    `<span style="${state.color ? `background:${HEADER_COLORS[i]}` : ""}">${ch}</span>`).join("");
  const cells = words.map((w) => w === null
    ? `<div class="cell free">${STAR}<b>FREE</b></div>`
    : `<div class="cell" style="--len:${Math.max(3, w.length)}"><span>${esc(w)}</span></div>`).join("");
  return `<article class="bc${state.color ? " colorful" : ""}" aria-label="Card ${k}">
    <div class="bhead"><div class="btitle" aria-hidden="true">${title}</div>
      <div class="bname">Name <span class="line"></span></div></div>
    <div class="board s${size}" style="--n:${size}">${cells}</div>
    <div class="bfoot"><span>Sight-Word Bingo</span><span>Card ${k} · Game ${esc(state.game)}</span></div>
  </article>`;
}

function render() {
  const words = pool();
  const err = problem(words);
  els.err.hidden = !err; els.err.textContent = err;
  els.print.disabled = els.openCaller.disabled = !!err;
  els.customWrap.hidden = state.list !== "custom";
  els.pageSize.textContent = `@page { size: ${state.paper}; margin: 10mm; }`;
  if (err) { els.sheets.innerHTML = ""; els.summary.textContent = ""; return; }

  const cards = makeCards(state.count, words);
  const pages = [];
  for (let i = 0; i < cards.length; i += state.per) {
    const slot = cards.slice(i, i + state.per).map((c, j) => cardHTML(c, i + j + 1));
    while (slot.length < state.per) slot.push(`<div class="bc empty"></div>`);
    pages.push(`<div class="sheet ${state.paper} per${state.per}">${slot.join("")}</div>`);
  }
  els.sheets.innerHTML = pages.join("");
  const sheetsN = pages.length;
  els.summary.textContent = `${cards.length} card${cards.length > 1 ? "s" : ""} on ${sheetsN} page${sheetsN > 1 ? "s" : ""} · ${words.length} words in the game`;
}

function update() { readForm(); save(); render(); resetCallerIfChanged(); }
for (const el of [els.list, els.size, els.per, els.paper, els.color]) el.addEventListener("change", update);
for (const el of [els.count, els.game, els.custom]) el.addEventListener("input", debounce(update, 250));
els.newGame.addEventListener("click", () => { els.game.value = randomCode(); update(); });
els.print.addEventListener("click", () => window.print());

function debounce(fn, ms) { let t; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; }

// ---------- caller ----------
const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
let call = { sig: "", deck: [], i: 0 };
const CALLKEY = "ship100.sightwordbingo.call";
const gameSig = () => `${state.game}|${state.list}|${state.size}|${pool().join(",")}`;

function newDeck() {
  call = { sig: gameSig(), deck: shuffle(pool(), Math.random), i: 0 };
  saveCall();
}
function saveCall() { try { localStorage.setItem(CALLKEY, JSON.stringify(call)); } catch { /* ignore */ } }
function loadCall() {
  try {
    const c = JSON.parse(localStorage.getItem(CALLKEY) || "null");
    if (c && c.sig === gameSig() && Array.isArray(c.deck)) { call = c; return; }
  } catch { /* ignore */ }
  newDeck();
}
function resetCallerIfChanged() { if (call.sig && call.sig !== gameSig()) call.sig = ""; }

function openCaller() {
  if (!call.sig) loadCall();
  els.noVoice.hidden = !!synth;
  els.speak.disabled = els.spell.disabled = !synth;
  drawCaller();
  els.caller.showModal();
  els.next.focus();
}
function closeCaller() { synth?.cancel(); els.caller.close(); }

const called = () => call.deck.slice(0, call.i);
function drawCaller() {
  const list = called();
  const cur = list[list.length - 1];
  els.bigWord.textContent = cur ?? "Ready?";
  els.bigWord.classList.toggle("idle", !cur);
  els.callCount.textContent = `${list.length} of ${call.deck.length} called`;
  els.next.disabled = call.i >= call.deck.length;
  els.next.firstChild.textContent = call.i >= call.deck.length ? "All words called " : list.length ? "Next word " : "First word ";
  els.again.disabled = !cur;
  els.called.innerHTML = list.slice().reverse().map((w) => `<li>${esc(w)}</li>`).join("");
}

function say(word) {
  if (!synth || !state.speak || !word) return;
  synth.cancel();
  const parts = [word];
  if (state.spell) parts.push(word.split("").join(", "), word);
  const voice = pickVoice();
  for (const text of parts) {
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.8; u.pitch = 1.05; u.lang = voice?.lang || "en-US";
    if (voice) u.voice = voice;
    synth.speak(u);
  }
}
let voiceCache = null;
function pickVoice() {
  if (voiceCache) return voiceCache;
  const vs = synth.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
  const lang = (navigator.language || "en-US").toLowerCase();
  voiceCache = vs.find((v) => v.lang.toLowerCase() === lang && v.localService)
    || vs.find((v) => v.lang.toLowerCase() === lang) || vs.find((v) => v.default) || vs[0] || null;
  return voiceCache;
}
synth?.addEventListener?.("voiceschanged", () => { voiceCache = null; });

function nextWord() {
  if (call.i >= call.deck.length) return;
  call.i++; saveCall(); drawCaller();
  say(call.deck[call.i - 1]);
  els.bigWord.classList.remove("pop"); void els.bigWord.offsetWidth; els.bigWord.classList.add("pop");
}

els.openCaller.addEventListener("click", openCaller);
els.closeCaller.addEventListener("click", closeCaller);
els.caller.addEventListener("close", () => synth?.cancel());
els.next.addEventListener("click", nextWord);
els.again.addEventListener("click", () => say(called().at(-1)));
els.speak.addEventListener("change", () => { state.speak = els.speak.checked; save(); if (!state.speak) synth?.cancel(); });
els.spell.addEventListener("change", () => { state.spell = els.spell.checked; save(); });
els.restart.addEventListener("click", () => {
  if (call.i && !confirm("Start over? The called words will be cleared.")) return;
  synth?.cancel(); newDeck(); els.checkOut.innerHTML = ""; drawCaller(); els.next.focus();
});
els.caller.addEventListener("keydown", (e) => {
  if (e.target.matches("input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === " " && e.target.matches("button:not(#next)")) return; // let Space press other buttons
  if (e.key === " " || e.key === "ArrowRight") { e.preventDefault(); nextWord(); }
  else if (e.key === "r" || e.key === "R") { e.preventDefault(); say(called().at(-1)); }
});

// Check a card: rebuild it from the game code and mark the called words.
els.checkForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const k = Math.round(+els.checkNum.value);
  if (!k || k < 1 || k > 40) { els.checkOut.innerHTML = `<p class="muted">Type the card number printed at the bottom of the card (1–40).</p>`; return; }
  const card = makeCards(k).at(-1);
  const size = state.size;
  const done = new Set(called().map((w) => w.toLowerCase()));
  const hit = card.map((w) => w === null || done.has(w.toLowerCase()));
  const lines = [];
  for (let r = 0; r < size; r++) lines.push([...Array(size)].map((_, c) => r * size + c));
  for (let c = 0; c < size; c++) lines.push([...Array(size)].map((_, r) => r * size + c));
  lines.push([...Array(size)].map((_, i) => i * size + i), [...Array(size)].map((_, i) => i * size + size - 1 - i));
  const win = lines.filter((l) => l.every((i) => hit[i]));
  const winCells = new Set(win.flat());
  const marked = hit.filter(Boolean).length - (size === 5 ? 1 : 0);
  const extra = k > state.count ? ` <span class="muted">(only ${state.count} were printed with these settings)</span>` : "";
  els.checkOut.innerHTML = `<p class="verdict ${win.length ? "yes" : "no"}">${win.length
    ? `Card ${k}: BINGO! 🎉`
    : `Card ${k}: not yet. ${marked} of ${cellsNeeded(size)} words called.`}${extra}</p>
    <div class="mini" style="--n:${size}" aria-label="Card ${k}">${card.map((w, i) =>
      `<span class="${w === null ? "free " : ""}${hit[i] ? "hit" : ""}${winCells.has(i) ? " win" : ""}">${w === null ? "★" : esc(w)}</span>`).join("")}</div>`;
});

// ---------- go ----------
fillForm();
save();
render();
