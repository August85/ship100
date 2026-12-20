// Preschool Worksheet Maker: Day 38 of Ship 100.
// Plain ES module, no build step. Every sheet is an SVG drawn from a seed,
// so the same link always gives the same sheet.

const W = 850;                                   // sheet width in SVG units
const H = { letter: 1120, a4: 1232 };            // matches the printable area at 0.4in margins
const FONT = "Andika, 'Comic Sans MS', 'Chalkboard SE', sans-serif";
const TYPES = ["trace", "match", "bigger", "count"];
const TYPE_NAME = { trace: "Tracing", match: "Matching", bigger: "Bigger", count: "Count & color", mix: "Mix" };

// ---------- seeded random ----------
function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const shuffle = (arr) => {
    const a2 = arr.slice();
    for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; }
    return a2;
  };
  return { next, int, shuffle, pick: (arr) => arr[Math.floor(next() * arr.length)], range: (lo, hi) => lo + next() * (hi - lo) };
}

// ---------- outline pictures (drawn in a 100×100 box, colorable) ----------
const star = (() => {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 19 : 45, a = (-90 + i * 36) * Math.PI / 180;
    p.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(54 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${p.join(" ")}"/>`;
})();
const sunRays = Array.from({ length: 8 }, (_, i) => {
  const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
  return `<line x1="${(50 + 28 * c).toFixed(1)}" y1="${(50 + 28 * s).toFixed(1)}" x2="${(50 + 44 * c).toFixed(1)}" y2="${(50 + 44 * s).toFixed(1)}"/>`;
}).join("");
const petals = Array.from({ length: 5 }, (_, i) => {
  const a = (-90 + i * 72) * Math.PI / 180;
  return `<circle cx="${(50 + 17 * Math.cos(a)).toFixed(1)}" cy="${(38 + 17 * Math.sin(a)).toFixed(1)}" r="12"/>`;
}).join("");

const SHAPES = {
  star,
  heart: `<path d="M50 86 C14 60 4 34 22 20 C36 10 48 20 50 30 C52 20 64 10 78 20 C96 34 86 60 50 86 Z"/>`,
  apple: `<path d="M53 30 L57 12"/><path d="M56 19 C64 8 78 10 78 14 C72 22 62 24 56 19 Z"/><path d="M50 32 C30 18 8 30 13 56 C17 80 35 94 50 85 C65 94 83 80 87 56 C92 30 70 18 50 32 Z"/>`,
  fish: `<path d="M74 50 L94 32 L94 68 Z"/><path d="M10 50 C26 24 60 22 78 50 C60 78 26 76 10 50 Z"/><circle class="ink" cx="28" cy="46" r="4"/><path d="M44 36 C50 44 50 56 44 64"/>`,
  house: `<path d="M16 50 L50 18 L84 50 Z"/><rect x="24" y="50" width="52" height="38"/><rect x="43" y="64" width="14" height="24"/><rect x="30" y="57" width="9" height="9"/><rect x="61" y="57" width="9" height="9"/>`,
  sun: `${sunRays}<circle cx="50" cy="50" r="21"/>`,
  flower: `<path d="M50 56 L50 94"/><path d="M50 80 C38 70 28 74 26 78 C34 84 44 84 50 80 Z"/>${petals}<circle cx="50" cy="38" r="10"/>`,
  balloon: `<path d="M50 72 C46 82 56 86 50 96"/><path d="M45 76 L55 76 L50 70 Z"/><ellipse cx="50" cy="38" rx="27" ry="33"/>`,
  tree: `<rect x="43" y="66" width="14" height="26"/><path d="M50 8 C68 8 78 22 74 34 C88 40 86 62 70 66 C62 74 38 74 30 66 C14 62 12 40 26 34 C22 22 32 8 50 8 Z"/>`,
  ball: `<circle cx="50" cy="50" r="40"/><path d="M14 36 C38 46 62 46 86 36"/><path d="M14 64 C38 54 62 54 86 64"/>`,
  moon: `<path d="M62 10 C36 14 20 34 22 56 C24 78 44 92 66 90 C48 82 38 66 40 48 C42 30 52 18 62 10 Z"/>`,
  cup: `<path d="M22 30 L30 86 L70 86 L78 30 Z"/><path d="M76 42 C92 42 92 68 72 68"/>`,
};
const SHAPE_NAMES = Object.keys(SHAPES);

function pic(name, cx, cy, size) {
  const s = size / 100;
  return `<g class="sh" transform="translate(${(cx - size / 2).toFixed(1)} ${(cy - size / 2).toFixed(1)}) scale(${s.toFixed(3)})">${SHAPES[name]}</g>`;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const text = (x, y, str, size, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" ${extra}>${esc(str)}</text>`;
// Big outlined digits a child can color in.
const bubble = (x, y, n, size) => `<text class="bubble" x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central">${n}</text>`;
const dot = (x, y) => `<circle class="ink" cx="${x}" cy="${y}" r="7"/>`;

// ---------- tracing patterns ----------
function poly(pts) { return "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L"); }
function sample(x0, x1, f, step = 3) {
  const pts = [];
  for (let x = x0; x < x1; x += step) pts.push([x, f(x)]);
  pts.push([x1, f(x1)]);
  return pts;
}
function fit(x0, x1, period) { const n = Math.max(1, Math.round((x1 - x0) / period)); return (x1 - x0) / n; }

const PATTERNS = {
  straight: (x0, x1, cy) => `M${x0} ${cy} L${x1} ${cy}`,
  wave: (x0, x1, cy, a, p) => { p = fit(x0, x1, p); return poly(sample(x0, x1, (x) => cy - a * Math.sin(2 * Math.PI * (x - x0) / p))); },
  zigzag: (x0, x1, cy, a, p) => {
    const half = fit(x0, x1, p) / 2, n = Math.round((x1 - x0) / half), pts = [[x0, cy + a]];
    for (let i = 1; i <= n; i++) pts.push([x0 + i * half, i % 2 ? cy - a : cy + a]);
    return poly(pts);
  },
  arches: (x0, x1, cy, a, p) => { p = fit(x0, x1, p); return poly(sample(x0, x1, (x) => cy + a - 2 * a * Math.abs(Math.sin(Math.PI * (x - x0) / p)))); },
  steps: (x0, x1, cy, a, p) => {
    const half = fit(x0, x1, p) / 2, n = Math.round((x1 - x0) / half);
    let d = `M${x0} ${cy + a}`;
    for (let i = 0; i < n; i++) {
      const up = i % 2 === 0, x = x0 + (i + 1) * half;
      d += ` L${(x - half).toFixed(1)} ${up ? cy - a : cy + a} L${x.toFixed(1)} ${up ? cy - a : cy + a}`;
      if (i < n - 1) d += ` L${x.toFixed(1)} ${up ? cy + a : cy - a}`;
    }
    return d;
  },
  loops: (x0, x1, cy, a) => {
    // Prolate cycloid: a row of cursive "l" loops that start and end on the baseline.
    const bx = a * 0.9, n = Math.max(3, Math.round((x1 - x0) / (2 * Math.PI * bx / 2.2))), c = (x1 - x0) / (2 * Math.PI * n), pts = [];
    for (let t = Math.PI; t <= Math.PI + 2 * Math.PI * n + 1e-6; t += 0.06) {
      pts.push([x0 + c * (t - Math.PI) - bx * Math.sin(t), cy + a - a * (1 + Math.cos(t))]);
    }
    return poly(pts);
  },
};
const TRACE_SETS = {
  easy: [["straight"], ["wave", 1, 150], ["zigzag", 1, 130], ["arches", 1, 120], ["steps", 1, 120]],
  hard: [["wave", 0.8, 80], ["zigzag", 0.8, 60], ["loops", 1], ["steps", 0.75, 84], ["zigzag", 1.1, 52], ["arches", 0.8, 70]],
};

// ---------- the four worksheet kinds ----------
// Each returns { title, say, body } for the content box (top..bottom).
const KINDS = {
  trace(r, level, top, bottom) {
    const rows = r.shuffle(TRACE_SETS[level]);
    const rh = (bottom - top) / rows.length, amp = Math.min(rh * 0.28, 38);
    const pals = r.shuffle(SHAPE_NAMES);
    let body = "";
    rows.forEach(([kind, ampK = 1, period = 100], i) => {
      const cy = top + rh * (i + 0.5), x0 = 150, x1 = 700;
      const d = PATTERNS[kind](x0, x1, cy, amp * ampK, period);
      body += `<path class="trace" d="${d}"/>`;
      body += pic(pals[(2 * i) % pals.length], 82, cy, 84) + pic(pals[(2 * i + 1) % pals.length], 772, cy, 84);
      const [, sx, sy] = d.match(/^M\s*([\d.]+)\s+([\d.]+)/);
      body += dot(+sx, +sy);
    });
    return { title: "Trace the lines", say: "Start at the big dot. Follow the dots to the other picture.", body };
  },

  match(r, level, top, bottom) {
    const n = level === "easy" ? 4 : 5, rh = (bottom - top) / n;
    let body = "";
    if (level === "easy") {
      const left = r.shuffle(SHAPE_NAMES).slice(0, n);
      const right = derange(r, left);
      left.forEach((s, i) => { const cy = top + rh * (i + 0.5); body += pic(s, 170, cy, Math.min(110, rh - 30)) + dot(265, cy); });
      right.forEach((s, i) => { const cy = top + rh * (i + 0.5); body += dot(585, cy) + pic(s, 680, cy, Math.min(110, rh - 30)); });
      return { title: "Find the twin", say: "Draw a line between the pictures that are the same.", body };
    }
    const nums = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, n);
    const right = derange(r, nums), icon = r.pick(["star", "heart", "ball", "moon"]);
    nums.forEach((k, i) => { const cy = top + rh * (i + 0.5); body += bubble(170, cy, k, 84) + dot(265, cy); });
    right.forEach((k, i) => { const cy = top + rh * (i + 0.5); body += dot(560, cy) + group(icon, k, 695, cy, 36); });
    return { title: "Match the numbers", say: "Draw a line from each number to the group with that many.", body };
  },

  bigger(r, level, top, bottom) {
    const n = level === "easy" ? 5 : 6, k = level === "easy" ? 2 : 3, rh = (bottom - top) / n;
    const max = Math.min(rh - 24, 150), xs = k === 2 ? [280, 570] : [190, 425, 660];
    const shapes = r.shuffle(SHAPE_NAMES);
    let body = "";
    for (let i = 0; i < n; i++) {
      const cy = top + rh * (i + 0.5);
      const sizes = k === 2 ? r.shuffle([1, r.range(0.42, 0.62)]) : r.shuffle([1, r.range(0.7, 0.8), r.range(0.42, 0.55)]);
      sizes.forEach((s, j) => { body += pic(shapes[i % shapes.length], xs[j], cy, max * s); });
      if (i < n - 1) body += `<line class="rule" x1="60" x2="790" y1="${(cy + rh / 2).toFixed(1)}" y2="${(cy + rh / 2).toFixed(1)}"/>`;
    }
    return k === 2
      ? { title: "Which is bigger?", say: "Circle the bigger picture in each row.", body }
      : { title: "Which is biggest?", say: "Circle the biggest picture in each row.", body };
  },

  count(r, level, top, bottom) {
    const n = 5, rh = (bottom - top) / n, max = level === "easy" ? 5 : 10;
    const shapes = r.shuffle(SHAPE_NAMES);
    // Every answer different where possible, so no two rows look alike.
    const answers = r.shuffle(Array.from({ length: max }, (_, i) => i + 1)).slice(0, n);
    let body = "";
    answers.forEach((k, i) => {
      const cy = top + rh * (i + 0.5), cell = Math.min(78, (rh - 16) / 2);
      const cells = r.shuffle(Array.from({ length: 10 }, (_, j) => j)).slice(0, k).sort((a, b) => a - b);
      cells.forEach((c) => {
        const col = c % 5, row = Math.floor(c / 5);
        const x = 55 + cell * (col + 0.5) + r.range(-4, 4), y = cy + (row - 0.5) * cell + r.range(-3, 3);
        body += pic(shapes[i], x, y, cell * 0.86);
      });
      let choices;
      if (level === "easy") choices = [1, 2, 3, 4, 5];
      else {
        const others = r.shuffle(Array.from({ length: 10 }, (_, j) => j + 1).filter((v) => v !== k)).slice(0, 3);
        choices = [k, ...others].sort((a, b) => a - b);
      }
      const gap = level === "easy" ? 64 : 80, x0 = 800 - gap * choices.length;
      choices.forEach((v, j) => { body += bubble(x0 + gap * (j + 0.5), cy, v, level === "easy" ? 50 : 58); });
      if (i < n - 1) body += `<line class="rule" x1="60" x2="790" y1="${(cy + rh / 2).toFixed(1)}" y2="${(cy + rh / 2).toFixed(1)}"/>`;
    });
    return { title: "Count and color", say: "Count the pictures. Color the right number. Then color the pictures!", body };
  },
};

// Shuffle so nothing stays directly across from its twin (too easy otherwise).
function derange(r, arr) {
  for (let tries = 0; tries < 50; tries++) {
    const out = r.shuffle(arr);
    if (out.every((v, i) => v !== arr[i])) return out;
  }
  return arr.slice(1).concat(arr[0]);
}
function group(icon, k, cx, cy, size) {
  const perRow = 5, rows = Math.ceil(k / perRow);
  let out = "";
  for (let i = 0; i < k; i++) {
    const row = Math.floor(i / perRow), inRow = row < rows - 1 ? perRow : k - row * perRow, col = i % perRow;
    const x = cx + (col - (inRow - 1) / 2) * (size + 6), y = cy + (row - (rows - 1) / 2) * (size + 8);
    out += pic(icon, x, y, size);
  }
  return out;
}

// ---------- one full sheet ----------
function sheetSVG({ type, level, paper, name, seed }) {
  const r = rng(seed), h = H[paper], top = 205, bottom = h - 60;
  const { title, say, body } = KINDS[type](r, level, top, bottom);
  const nameLine = name
    ? text(60, 58, `Name: ${name}`, 26)
    : text(60, 58, "Name:", 26) + `<line class="rule dark" x1="140" x2="470" y1="60" y2="60"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(title)} worksheet. ${esc(say)}" font-family="${FONT}">
<style>
  text{fill:#222}
  .sh *{fill:#fff;stroke:#222;stroke-width:3;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}
  .ink,.sh .ink{fill:#222;stroke:none}
  .bubble{fill:#fff;stroke:#222;stroke-width:2.5;font-weight:700;stroke-linejoin:round}
  .trace{fill:none;stroke:#8a8a8a;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:0.5 12}
  .rule{stroke:#d6d6d6;stroke-width:2;stroke-dasharray:6 8}
  .rule.dark{stroke:#222;stroke-dasharray:none}
</style>
<rect width="${W}" height="${h}" fill="#fff"/>
${nameLine}
${text(790, 58, "★ ★ ★", 26, 'text-anchor="end" fill="#bbb" style="fill:#fff;stroke:#222;stroke-width:1.5"')}
${text(W / 2, 128, title, 50, 'text-anchor="middle" font-weight="700"')}
${text(W / 2, 172, say, 23, 'text-anchor="middle" style="fill:#555"')}
${body}
${text(W / 2, h - 18, "Preschool Worksheet Maker · august85.github.io/ship100", 14, 'text-anchor="middle" style="fill:#aaa"')}
</svg>`;
}

// ---------- page wiring ----------
const $ = (s) => document.querySelector(s);
const sheetsEl = $("#sheets"), statusEl = $("#status"), nameEl = $("#name");
const get = (n) => document.querySelector(`input[name="${n}"]:checked`).value;
const set = (n, v) => { const el = document.querySelector(`input[name="${n}"][value="${v}"]`); if (el) el.checked = true; };
const newSeed = () => Math.floor(Math.random() * 90000) + 10000;
let seed = newSeed();

function load() {
  try {
    const p = JSON.parse(localStorage.getItem("ship100-worksheets") || "{}");
    ["type", "level", "paper", "pages"].forEach((k) => p[k] && set(k, p[k]));
    if (typeof p.name === "string") nameEl.value = p.name;
  } catch { /* private mode: fine */ }
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get("t")) set("type", h.get("t"));
  if (h.get("l")) set("level", h.get("l"));
  if (/^\d{1,9}$/.test(h.get("s") || "")) seed = +h.get("s");
}
function save() {
  try {
    localStorage.setItem("ship100-worksheets", JSON.stringify({ type: get("type"), level: get("level"), paper: get("paper"), pages: get("pages"), name: nameEl.value }));
  } catch { /* ignore */ }
}

function render() {
  const type = get("type"), level = get("level"), paper = get("paper"), pages = +get("pages"), name = nameEl.value.trim();
  const mixOrder = rng(seed ^ 0x5eed).shuffle(TYPES);
  let html = "";
  for (let i = 0; i < pages; i++) {
    const t = type === "mix" ? mixOrder[i % TYPES.length] : type;
    html += `<div class="sheet">${sheetSVG({ type: t, level, paper, name, seed: seed + i * 7919 })}</div>`;
  }
  sheetsEl.innerHTML = html;
  $("#page-size").textContent = `@page { size: ${paper === "a4" ? "A4" : "letter"}; margin: 0.4in; }`;
  history.replaceState(null, "", `#t=${type}&l=${level}&s=${seed}`);
  statusEl.textContent = `${TYPE_NAME[type]} · ${level === "easy" ? "ages 3–4" : "ages 5–6"} · sheet #${seed}${pages > 1 ? ` (+${pages - 1} more)` : ""}. The address bar now links to this exact sheet.`;
  save();
}

function fresh() { seed = newSeed(); render(); }
async function print() { try { await document.fonts.ready; } catch { /* ignore */ } window.print(); }

load();
render();
document.querySelectorAll("#controls input[type=radio]").forEach((el) => el.addEventListener("change", (e) => { if (e.target.name === "type" || e.target.name === "level") seed = newSeed(); render(); }));
nameEl.addEventListener("input", render);
$("#new").addEventListener("click", fresh);
$("#print").addEventListener("click", print);
document.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target === nameEl) return;
  if (e.key === "n" || e.key === "N") fresh();
  if (e.key === "p" || e.key === "P") print();
});
// Redraw once Andika arrives so text sizes are right.
document.fonts?.ready.then(render).catch(() => {});
