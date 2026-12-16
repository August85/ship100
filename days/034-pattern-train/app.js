// Pattern Train: Day 34 of Ship 100.
// Plain ES module, no build step, no network. Only the current step is kept in localStorage.

const $ = (s) => document.querySelector(s);
const trainEl = $("#train"), paletteEl = $("#palette"), promptEl = $("#prompt");
const roundEl = $("#round"), kindEl = $("#kind"), starsEl = $("#stars");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- pieces ----------
const COLORS = {
  red: "#e5484d", blue: "#3b82f6", yellow: "#f5c518",
  green: "#30a46c", purple: "#8e4ec6", orange: "#f76b15",
};
const starPts = (() => {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 19 : 44, a = -Math.PI / 2 + (i * Math.PI) / 5;
    p.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(54 + r * Math.sin(a)).toFixed(1)}`);
  }
  return p.join(" ");
})();
const SHAPES = {
  circle: (f) => `<circle cx="50" cy="50" r="40" fill="${f}"/>`,
  square: (f) => `<rect x="12" y="12" width="76" height="76" rx="10" fill="${f}"/>`,
  triangle: (f) => `<polygon points="50,8 93,88 7,88" stroke-linejoin="round" fill="${f}"/>`,
  star: (f) => `<polygon points="${starPts}" stroke-linejoin="round" fill="${f}"/>`,
  heart: (f) => `<path d="M50 88C20 66 6 50 6 33 6 19 17 9 30 9c9 0 16 5 20 13 4-8 11-13 20-13 13 0 24 10 24 24 0 17-14 33-44 55Z" fill="${f}"/>`,
  diamond: (f) => `<polygon points="50,6 90,50 50,94 10,50" stroke-linejoin="round" fill="${f}"/>`,
};
const svg = (p) =>
  `<svg viewBox="0 0 100 100" aria-hidden="true" stroke="rgba(0,0,0,.35)" stroke-width="4">${SHAPES[p.shape](COLORS[p.color])}</svg>`;
const nameOf = (p) => `${p.color} ${p.shape}`;
const same = (a, b) => a.shape === b.shape && a.color === b.color;

// ---------- levels ----------
// kinds: the repeating unit. blanks: how many empty cars. where: end | middle | any.
const LEVELS = [
  { kinds: ["AB"], blanks: 1, where: "end", choices: 2 },
  { kinds: ["AB"], blanks: 1, where: "end", choices: 3 },
  { kinds: ["AAB", "ABB"], blanks: 1, where: "end", choices: 3 },
  { kinds: ["ABC"], blanks: 1, where: "end", choices: 3 },
  { kinds: ["AB", "AAB", "ABB", "ABC"], blanks: 2, where: "end", choices: 3 },
  { kinds: ["AB", "ABB", "ABC", "AABB"], blanks: 1, where: "middle", choices: 4 },
  { kinds: ["ABB", "ABC", "AABB"], blanks: 2, where: "any", choices: 4, lookalikes: true },
];
const ROUNDS_PER_LEVEL = 2;

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};

const state = {
  level: Math.min(store.get("pt.level", 0), LEVELS.length - 1),
  inLevel: 0,
  done: 0,
  voice: store.get("pt.voice", true),
  cars: [],      // { piece, filled }
  answer: [],    // correct piece per car
  choices: [],
  target: -1,
  misses: 0,
  busy: false,
};

const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[rand(a.length)];

let lastKey = "";
function makeRound() {
  const L = LEVELS[state.level];
  let kind, symbols, seq, key;
  for (let tries = 0; tries < 20; tries++) {
    kind = pick(L.kinds);
    const letters = [...new Set(kind)];
    const shapes = shuffle(Object.keys(SHAPES)).slice(0, letters.length);
    const colors = shuffle(Object.keys(COLORS)).slice(0, letters.length);
    symbols = Object.fromEntries(letters.map((l, i) => [l, { shape: shapes[i], color: colors[i] }]));
    const len = kind.length === 4 ? 8 : 6;
    seq = Array.from({ length: len }, (_, i) => symbols[kind[i % kind.length]]);
    key = seq.map(nameOf).join();
    if (key !== lastKey) break;
  }
  lastKey = key;

  // which cars are empty
  const n = seq.length;
  let blanks;
  if (L.where === "end") blanks = Array.from({ length: L.blanks }, (_, i) => n - 1 - i);
  else {
    // keep at least one full unit visible at the start so the pattern can be read
    const from = L.where === "middle" ? kind.length : kind.length;
    const to = L.where === "middle" ? n - 2 : n - 1;
    const pool = shuffle(Array.from({ length: to - from + 1 }, (_, i) => from + i));
    blanks = pool.slice(0, L.blanks);
  }
  state.answer = seq;
  state.cars = seq.map((p, i) => ({ piece: blanks.includes(i) ? null : p }));

  // palette: every symbol in the unit, plus distractors
  const choices = Object.values(symbols);
  const usedShapes = new Set(choices.map((c) => c.shape));
  const usedColors = new Set(choices.map((c) => c.color));
  while (choices.length < L.choices) {
    let d;
    if (L.lookalikes) {
      // same shape as a real piece, different color
      const base = pick(Object.values(symbols));
      d = { shape: base.shape, color: pick(Object.keys(COLORS).filter((c) => !usedColors.has(c))) };
    } else {
      d = {
        shape: pick(Object.keys(SHAPES).filter((s) => !usedShapes.has(s))),
        color: pick(Object.keys(COLORS).filter((c) => !usedColors.has(c))),
      };
    }
    if (!choices.some((c) => same(c, d))) { choices.push(d); usedShapes.add(d.shape); usedColors.add(d.color); }
  }
  state.choices = shuffle(choices);
  state.kind = kind;
  state.misses = 0;
  state.target = firstEmpty();
}

const firstEmpty = () => state.cars.findIndex((c) => !c.piece);

// ---------- render ----------
const ENGINE = `<svg viewBox="0 0 120 100" aria-hidden="true">
  <rect x="58" y="22" width="50" height="56" rx="6" fill="var(--accent)"/>
  <rect x="66" y="30" width="34" height="22" rx="4" fill="var(--sky)"/>
  <rect x="52" y="14" width="62" height="10" rx="4" fill="#3d3a36"/>
  <rect x="10" y="44" width="56" height="34" rx="12" fill="var(--accent)"/>
  <rect x="18" y="24" width="14" height="22" rx="3" fill="#3d3a36"/>
  <rect x="14" y="20" width="22" height="7" rx="3" fill="#3d3a36"/>
  <path d="M10 70 L0 86 H22 Z" fill="#3d3a36"/>
  <circle cx="34" cy="84" r="12" fill="#3d3a36" stroke="#8b8680" stroke-width="4"/>
  <circle cx="86" cy="84" r="12" fill="#3d3a36" stroke="#8b8680" stroke-width="4"/>
  <circle cx="10" cy="58" r="5" fill="#ffd84d"/>
</svg><span class="puff"></span>`;

function render() {
  const L = LEVELS[state.level];
  roundEl.textContent = state.done + 1;
  kindEl.textContent = `step ${state.level + 1} · ${state.kind}`;
  starsEl.textContent = "★".repeat(Math.min(state.done, 30));
  starsEl.setAttribute("aria-label", `Trains finished: ${state.done}`);

  trainEl.innerHTML = `<div class="engine" role="listitem" aria-label="Engine">${ENGINE}</div>`;
  state.cars.forEach((c, i) => {
    const el = document.createElement("div");
    el.className = "car";
    el.dataset.i = i;
    el.setAttribute("role", "listitem");
    if (c.piece) {
      el.innerHTML = svg(c.piece);
      el.setAttribute("aria-label", `Car ${i + 1}: ${nameOf(c.piece)}`);
    } else {
      el.classList.add("empty");
      if (i === state.target) el.classList.add("target");
      el.innerHTML = `<span class="q" aria-hidden="true">?</span>`;
      el.setAttribute("aria-label", `Car ${i + 1}: empty${i === state.target ? ", selected" : ""}`);
      el.tabIndex = 0;
      el.addEventListener("click", () => selectTarget(i));
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectTarget(i); } });
    }
    trainEl.append(el);
  });

  paletteEl.innerHTML = "";
  state.choices.forEach((p) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "piece";
    b.innerHTML = svg(p);
    b.setAttribute("aria-label", nameOf(p));
    b._piece = p;
    b.addEventListener("pointerdown", (e) => startDrag(e, b));
    b.addEventListener("click", (e) => { if (b._dragged) { b._dragged = false; return; } place(p, state.target, b); });
    paletteEl.append(b);
  });
  promptEl.textContent = L.blanks > 1 || L.where !== "end" ? "Fill the empty cars!" : "What comes next?";
}

function selectTarget(i) {
  if (state.busy || state.cars[i].piece) return;
  state.target = i;
  trainEl.querySelectorAll(".car.empty").forEach((el) => {
    const on = +el.dataset.i === i;
    el.classList.toggle("target", on);
    el.setAttribute("aria-label", `Car ${+el.dataset.i + 1}: empty${on ? ", selected" : ""}`);
  });
  sayIt("Which one goes here?");
}

// ---------- drag ----------
let drag = null;
function startDrag(e, btn) {
  if (state.busy || e.button > 0) return;
  btn._dragged = false;
  drag = { btn, x0: e.clientX, y0: e.clientY, ghost: null, over: -1 };
  btn.setPointerCapture(e.pointerId);
  btn.addEventListener("pointermove", onMove);
  btn.addEventListener("pointerup", onUp);
  btn.addEventListener("pointercancel", onCancel);
  unlockAudio();
}
function onMove(e) {
  if (!drag) return;
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  if (!drag.ghost && Math.hypot(dx, dy) < 8) return;
  if (!drag.ghost) {
    drag.ghost = document.createElement("div");
    drag.ghost.className = "ghost";
    drag.ghost.innerHTML = svg(drag.btn._piece);
    document.body.append(drag.ghost);
    drag.btn.classList.add("lifted");
  }
  drag.ghost.style.left = e.clientX + "px";
  drag.ghost.style.top = e.clientY + "px";
  const i = carNear(e.clientX, e.clientY);
  if (i !== drag.over) {
    trainEl.querySelector(".car.over")?.classList.remove("over");
    if (i >= 0) trainEl.querySelector(`.car[data-i="${i}"]`).classList.add("over");
    drag.over = i;
  }
}
// Forgiving drop: nearest empty car horizontally, if the pointer is roughly at train height.
function carNear(x, y) {
  const tr = trainEl.getBoundingClientRect();
  if (y < tr.top - 70 || y > tr.bottom + 50) return -1;
  let best = -1, bestD = Infinity;
  trainEl.querySelectorAll(".car.empty").forEach((el) => {
    const r = el.getBoundingClientRect();
    const d = Math.abs(x - (r.left + r.width / 2));
    if (d < bestD && d < r.width * 1.2) { bestD = d; best = +el.dataset.i; }
  });
  return best;
}
function endDrag(e) {
  const d = drag;
  drag = null;
  d.btn.removeEventListener("pointermove", onMove);
  d.btn.removeEventListener("pointerup", onUp);
  d.btn.removeEventListener("pointercancel", onCancel);
  d.btn.classList.remove("lifted");
  trainEl.querySelector(".car.over")?.classList.remove("over");
  return d;
}
function onUp(e) {
  if (!drag) return;
  const d = endDrag(e);
  if (!d.ghost) return; // a tap; the click handler places it
  d.btn._dragged = true;
  setTimeout(() => (d.btn._dragged = false), 0);
  if (d.over >= 0) {
    const ok = place(d.btn._piece, d.over, d.btn);
    if (ok) { d.ghost.remove(); return; }
  }
  flyBack(d);
}
function onCancel() { if (drag) { const d = endDrag(); if (d.ghost) flyBack(d); } }
function flyBack(d) {
  const r = d.btn.getBoundingClientRect();
  d.ghost.classList.add("back");
  d.ghost.style.left = r.left + r.width / 2 + "px";
  d.ghost.style.top = r.top + r.height / 2 + "px";
  setTimeout(() => d.ghost.remove(), 280);
}

// ---------- game ----------
function place(piece, i, btn) {
  if (state.busy || i < 0 || state.cars[i]?.piece) return false;
  const carEl = trainEl.querySelector(`.car[data-i="${i}"]`);
  if (!same(piece, state.answer[i])) {
    state.misses++;
    carEl.classList.remove("shake"); void carEl.offsetWidth; carEl.classList.add("shake");
    tone([330, 262], 0.12, "triangle");
    promptEl.textContent = "Hmm, look again!";
    sayIt(`Not the ${nameOf(piece)}. Look again!`);
    if (state.misses >= 2) hint(i);
    return false;
  }
  state.cars[i].piece = piece;
  carEl.className = "car pop";
  carEl.innerHTML = svg(piece);
  carEl.removeAttribute("tabindex");
  carEl.setAttribute("aria-label", `Car ${i + 1}: ${nameOf(piece)}`);
  paletteEl.querySelectorAll(".piece.hint").forEach((p) => p.classList.remove("hint"));
  state.misses = 0;
  tone([523, 659, 784], 0.09, "sine");

  const next = firstEmpty();
  if (next >= 0) {
    state.target = next;
    const t = trainEl.querySelector(`.car[data-i="${next}"]`);
    t.classList.add("target");
    t.setAttribute("aria-label", `Car ${next + 1}: empty, selected`);
    promptEl.textContent = "Yes! One more.";
    sayIt(`Yes, ${nameOf(piece)}! One more.`);
    btn?.focus?.();
  } else {
    finish(piece);
  }
  return true;
}

function hint(i) {
  const want = state.answer[i];
  paletteEl.querySelectorAll(".piece").forEach((b) => b.classList.toggle("hint", same(b._piece, want)));
}

function finish(piece) {
  state.busy = true;
  state.done++;
  state.inLevel++;
  let up = false;
  if (state.inLevel >= ROUNDS_PER_LEVEL && state.level < LEVELS.length - 1) {
    state.level++; state.inLevel = 0; up = true;
    store.set("pt.level", state.level);
  }
  starsEl.textContent = "★".repeat(Math.min(state.done, 30));
  starsEl.setAttribute("aria-label", `Trains finished: ${state.done}`);
  const cheer = pick(["All aboard!", "Choo choo!", "You did it!", "Off we go!"]);
  promptEl.textContent = up ? `${cheer} A trickier train is coming…` : cheer;
  sayIt(`${nameOf(piece)}! ${cheer}`);
  whistle();
  setTimeout(() => {
    trainEl.classList.add("leaving");
    setTimeout(nextTrain, reduceMotion ? 400 : 1400);
  }, 700);
}

function nextTrain() {
  makeRound();
  render();
  trainEl.classList.remove("leaving");
  if (!reduceMotion) {
    trainEl.classList.add("arriving");
    void trainEl.offsetWidth;
    trainEl.classList.remove("arriving");
    trainEl.classList.add("settle");
    setTimeout(() => trainEl.classList.remove("settle"), 1050);
  }
  state.busy = false;
  setTimeout(readPattern, reduceMotion ? 100 : 900);
}

// ---------- sound & voice ----------
let ctx = null;
function unlockAudio() {
  if (ctx || !state.voice) return;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}
function tone(freqs, step, type) {
  if (!state.voice) return;
  unlockAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime;
  freqs.forEach((f, k) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0 + k * step);
    g.gain.exponentialRampToValueAtTime(0.18, t0 + k * step + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + k * step + step * 1.6);
    o.connect(g).connect(ctx.destination);
    o.start(t0 + k * step); o.stop(t0 + k * step + step * 1.8);
  });
}
function whistle() {
  if (!state.voice) return;
  unlockAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime + 0.05;
  [[0, 0.35], [0.45, 0.6]].forEach(([s, len]) => {
    [587, 740, 880].forEach((f) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + s);
      g.gain.exponentialRampToValueAtTime(0.07, t0 + s + 0.05);
      g.gain.setValueAtTime(0.07, t0 + s + len - 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + s + len);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + s); o.stop(t0 + s + len + 0.05);
    });
  });
}
function sayIt(text) {
  if (!state.voice || !("speechSynthesis" in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.9; u.pitch = 1.15;
    speechSynthesis.speak(u);
  } catch { /* no voices */ }
}
function readPattern() {
  const words = state.cars.map((c) => (c.piece ? nameOf(c.piece) : "what?"));
  sayIt(words.join(", ") + ".");
}

// ---------- controls ----------
const voiceBtn = $("#voice");
function syncVoice() {
  voiceBtn.setAttribute("aria-pressed", String(state.voice));
  voiceBtn.textContent = state.voice ? "🗣️" : "🔇";
}
voiceBtn.addEventListener("click", () => {
  state.voice = !state.voice;
  store.set("pt.voice", state.voice);
  if (!state.voice) try { speechSynthesis.cancel(); } catch {}
  syncVoice();
});
$("#hear").addEventListener("click", () => { unlockAudio(); readPattern(); });
$("#skip").addEventListener("click", () => { if (!state.busy) { makeRound(); render(); readPattern(); } });
$("#reset").addEventListener("click", () => {
  state.level = 0; state.inLevel = 0; state.done = 0; state.busy = false;
  store.set("pt.level", 0);
  trainEl.classList.remove("leaving", "arriving", "settle");
  makeRound(); render();
  $("#app").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
});

syncVoice();
makeRound();
render();
