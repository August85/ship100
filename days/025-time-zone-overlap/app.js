// Time Zone Overlap: Day 25 of Ship 100.
// Pick your team's cities, see the day side by side, copy a "let's meet at" line.
// No network calls: city list is bundled, time zone math is the browser's own Intl API (DST included).
import { CITIES } from "./cities.js";

const $ = (s) => document.querySelector(s);
const HOUR = 3600e3, MIN = 60e3;
const SCORE = { work: 0, edge: 1, late: 2, off: 4 };

const store = {
  get(k, d) { try { const v = localStorage.getItem("tzo:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("tzo:" + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

const DEFAULT_PEOPLE = [
  { name: "Bay Area", tz: "America/Los_Angeles", ws: 9, we: 18 },
  { name: "Bengaluru", tz: "Asia/Kolkata", ws: 9, we: 18 },
  { name: "London", tz: "Europe/London", ws: 9, we: 18 },
];

const isoToday = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the viewer's zone

const state = {
  people: store.get("people", DEFAULT_PEOPLE),
  dur: store.get("dur", 60),
  date: isoToday(),
  start: null, // minutes after midnight in the base (first) city; null = pick the best slot
};
if (!Array.isArray(state.people) || !state.people.length || !state.people.every((p) => p && validTz(p.tz))) state.people = DEFAULT_PEOPLE;

// ---------- share link: #c=Name|Zone|9|18;...&dur=60&date=2026-12-01&t=480
(function readHash() {
  const q = new URLSearchParams(location.hash.slice(1));
  const c = q.get("c");
  if (c) {
    const people = c.split(";").map((row) => {
      const [name, tz, ws, we] = row.split("|");
      return { name, tz, ws: clampH(+ws, 9), we: clampH(+we, 18) };
    }).filter((p) => p.name && validTz(p.tz)).slice(0, 8);
    if (people.length) state.people = people;
  }
  if ([30, 45, 60, 90].includes(+q.get("dur"))) state.dur = +q.get("dur");
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get("date") || "")) state.date = q.get("date");
  const t = q.get("t");
  if (t !== null && t !== "" && +t >= 0 && +t < 1440 && +t % 30 === 0) state.start = +t;
})();

function clampH(n, d) { return Number.isInteger(n) && n >= 0 && n <= 24 ? n : d; }
function validTz(tz) { try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return !!tz; } catch { return false; } }

// ---------- time zone math
const fmtCache = new Map();
function fmt(tz, opts) {
  const key = tz + JSON.stringify(opts);
  if (!fmtCache.has(key)) fmtCache.set(key, new Intl.DateTimeFormat("en-US", { timeZone: tz, ...opts }));
  return fmtCache.get(key);
}
function parts(ms, tz) {
  const o = {};
  for (const p of fmt(tz, { hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", weekday: "short" }).formatToParts(ms)) o[p.type] = p.value;
  return { y: +o.year, mo: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, wd: o.weekday };
}
function offset(ms, tz) {
  const p = parts(ms, tz);
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) - Math.floor(ms / MIN) * MIN;
}
// UTC ms of local midnight on `date` in `tz`
function zonedMidnight(date, tz) {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  const o1 = offset(guess, tz);
  let u = guess - o1;
  const o2 = offset(u, tz);
  if (o2 !== o1) u = guess - o2;
  return u;
}
const timeStr = (ms, tz) => fmt(tz, { hour: "numeric", minute: "2-digit" }).format(ms);
function shortTime(ms, tz) {
  const p = parts(ms, tz);
  const h12 = p.h % 12 || 12;
  return h12 + (p.mi ? ":" + String(p.mi).padStart(2, "0") : "") + (p.h < 12 ? "a" : "p");
}
const zoneAbbr = (ms, tz) => (fmt(tz, { timeZoneName: "short" }).formatToParts(ms).find((p) => p.type === "timeZoneName") || {}).value || tz;
const dayStr = (ms, tz) => fmt(tz, { weekday: "short", day: "numeric", month: "short" }).format(ms);

// Minutes outside working hours (0 = inside), or Infinity on a weekend / no working hours set.
function outside(ms, person) {
  const p = parts(ms, person.tz);
  if (p.wd === "Sat" || p.wd === "Sun") return Infinity;
  const m = p.h * 60 + p.mi;
  const ws = person.ws * 60, we = person.we * 60;
  if (ws === we) return Infinity;
  const inside = ws < we ? m >= ws && m < we : m >= ws || m < we; // overnight shifts wrap
  if (inside) return 0;
  return Math.min((m - we + 1440) % 1440, (ws - m + 1440) % 1440) + 1; // +1: the first minute out still counts
}
// work = inside working hours; edge = within 2h of them; late = within 4h; off = asleep or weekend
function classify(ms, person) {
  const d = outside(ms, person);
  return d === 0 ? "work" : d <= 121 ? "edge" : d <= 241 ? "late" : "off";
}
// Pain grows with the square of the hours outside the workday, so one person at 3am costs
// more than two people at 7am and 8pm. That spreads the inconvenience around.
function meetingPain(startMs, person) {
  let worst = 0;
  for (let t = startMs; t < startMs + state.dur * MIN; t += 15 * MIN) {
    const d = outside(t, person);
    worst = Math.max(worst, d === Infinity ? 1000 : (d / 60) ** 2);
  }
  return worst;
}
// Worst moment of the meeting for one person
function meetingClass(startMs, person) {
  let worst = "work";
  for (let t = startMs; t < startMs + state.dur * MIN; t += 15 * MIN) {
    const c = classify(t, person);
    if (SCORE[c] > SCORE[worst]) worst = c;
  }
  return worst;
}
function rank(base) {
  const slots = [];
  for (let k = 0; k < 48; k++) {
    const startMs = base + k * 30 * MIN;
    const cls = state.people.map((p) => meetingClass(startMs, p));
    const total = state.people.reduce((sum, p) => sum + meetingPain(startMs, p), 0);
    slots.push({ min: k * 30, startMs, cls, total, worst: Math.max(...cls.map((c) => SCORE[c])) });
  }
  return slots.sort((a, b) => a.total - b.total || a.min - b.min);
}

// ---------- rendering
function save() {
  store.set("people", state.people);
  store.set("dur", state.dur);
}

function renderPeople() {
  const hourOpts = (sel) => Array.from({ length: 25 }, (_, h) =>
    `<option value="${h}"${h === sel ? " selected" : ""}>${h === 24 ? "midnight" : (h % 12 || 12) + (h < 12 ? " AM" : " PM")}</option>`).join("");
  const now = Date.now();
  $("#people").innerHTML = state.people.map((p, i) => `
    <li data-i="${i}">
      <div class="who">
        <b>${esc(p.name)}</b>${i === 0 ? ' <span class="tag">base</span>' : ""}
        <span class="muted small">${esc(p.tz.replace(/_/g, " "))} · ${zoneAbbr(now, p.tz)} · now ${timeStr(now, p.tz)}</span>
      </div>
      <div class="hrs">
        <label class="inline"><span class="sr">${esc(p.name)} work starts</span><select data-k="ws">${hourOpts(p.ws)}</select></label>
        <span aria-hidden="true">–</span>
        <label class="inline"><span class="sr">${esc(p.name)} work ends</span><select data-k="we">${hourOpts(p.we)}</select></label>
      </div>
      <div class="acts">
        ${i ? `<button type="button" data-act="base" title="Use as the grid's base time zone">Make base</button>` : ""}
        <button type="button" data-act="del" aria-label="Remove ${esc(p.name)}" ${state.people.length < 2 ? "disabled" : ""}>×</button>
      </div>
    </li>`).join("");
}

function render() {
  const anchor = state.people[0];
  const base = zonedMidnight(state.date, anchor.tz);
  const ranked = rank(base);
  if (state.start === null) state.start = ranked[0].min;
  const startMs = base + state.start * MIN;
  const endMs = startMs + state.dur * MIN;

  $("#anchor-name").textContent = anchor.name;
  $("#anchor-name-2").textContent = anchor.name;

  // grid
  const now = Date.now();
  const cols = Array.from({ length: 24 }, (_, c) => base + c * HOUR);
  const inMeeting = (t) => t + HOUR > startMs && t < endMs;
  let html = `<thead><tr><th scope="col" class="rowh">${esc(dayStr(base + 12 * HOUR, anchor.tz))}</th>`;
  html += cols.map((t, c) =>
    `<th scope="col" class="${inMeeting(t) ? "sel" : ""}${now >= t && now < t + HOUR ? " now" : ""}"><button type="button" data-col="${c}" aria-label="Meet at ${timeStr(t, anchor.tz)} ${esc(anchor.name)} time">${shortTime(t, anchor.tz)}</button></th>`).join("");
  html += "</tr></thead><tbody>";
  for (const p of state.people) {
    html += `<tr><th scope="row" class="rowh">${esc(p.name)}<span>${zoneAbbr(base + 12 * HOUR, p.tz)}</span></th>`;
    html += cols.map((t, c) => {
      const lp = parts(t, p.tz);
      const newDay = c > 0 && parts(t - HOUR, p.tz).d !== lp.d;
      const label = newDay ? lp.wd : shortTime(t, p.tz);
      return `<td data-col="${c}" class="${classify(t, p)}${inMeeting(t) ? " sel" : ""}${newDay ? " newday" : ""}">${label}</td>`;
    }).join("");
    html += "</tr>";
  }
  html += `<tr class="all"><th scope="row" class="rowh">Everyone</th>`;
  html += cols.map((t, c) => {
    const worst = state.people.map((p) => classify(t, p)).reduce((a, b) => (SCORE[b] > SCORE[a] ? b : a), "work");
    return `<td data-col="${c}" class="${worst}${inMeeting(t) ? " sel" : ""}">${worst === "work" ? "✓" : ""}</td>`;
  }).join("");
  $("#grid").innerHTML = html + "</tbody>";

  // shared working hours, in half-hour steps, as ranges in the base city's time
  const ranges = [];
  for (let k = 0; k < 48; k++) {
    const t = base + k * 30 * MIN;
    const ok = state.people.every((p) => classify(t, p) === "work" && classify(t + 29 * MIN, p) === "work");
    if (!ok) continue;
    const last = ranges[ranges.length - 1];
    if (last && last[1] === t) last[1] = t + 30 * MIN; else ranges.push([t, t + 30 * MIN]);
  }
  const ov = $("#overlap");
  if (state.people.length < 2) { ov.textContent = "Add a second city to see the overlap."; ov.className = "overlap none"; }
  else if (!ranges.length) { ov.textContent = "No time when everyone is in working hours that day. The best compromise is picked below."; ov.className = "overlap none"; }
  else {
    const hrs = ranges.reduce((s, [a, b]) => s + (b - a), 0) / HOUR;
    ov.textContent = `Everyone overlaps for ${hrs} hour${hrs === 1 ? "" : "s"}: ` + ranges.map(([a, b]) => `${timeStr(a, anchor.tz)} – ${timeStr(b, anchor.tz)}`).join(", ") + ` ${anchor.name} time.`;
    ov.className = "overlap";
  }

  // start picker
  $("#start").innerHTML = Array.from({ length: 48 }, (_, k) =>
    `<option value="${k * 30}"${k * 30 === state.start ? " selected" : ""}>${timeStr(base + k * 30 * MIN, anchor.tz)}</option>`).join("");

  // best slots (distinct, at least an hour apart)
  const picks = [];
  for (const s of ranked) {
    if (picks.length === 3) break;
    if (picks.every((p) => Math.abs(p.min - s.min) >= 60)) picks.push(s);
  }
  $("#suggest").innerHTML = '<span class="muted small">Best:</span>' + picks.map((s) => {
    const n = s.cls.filter((c) => c !== "work").length;
    const note = n === 0 ? "everyone working" : s.worst <= 2 ? `${n} early/late` : `${n} off-hours`;
    return `<button type="button" class="chip ${s.worst === 0 ? "good" : s.worst <= 2 ? "ok" : "bad"}${s.min === state.start ? " on" : ""}" data-min="${s.min}">${timeStr(s.startMs, anchor.tz)} <small>${note}</small></button>`;
  }).join("");

  // verdict per person
  const words = { work: "in working hours", edge: "a bit early or late", late: "very early or late", off: "middle of the night" };
  $("#verdict").innerHTML = state.people.map((p) => {
    const c = meetingClass(startMs, p);
    const lp = parts(startMs, p.tz);
    const why = c === "off" && (lp.wd === "Sat" || lp.wd === "Sun") ? "weekend" : words[c];
    return `<li class="${c}"><b>${esc(p.name)}</b> <span>${timeStr(startMs, p.tz)} – ${timeStr(endMs, p.tz)} ${dayDiff(startMs, p.tz, anchor.tz)}</span><span class="why">${why}</span></li>`;
  }).join("");

  // the line to copy
  const len = state.dur === 60 ? "1 hour" : state.dur === 90 ? "90 min" : state.dur + " min";
  const bits = state.people.map((p) => `${timeStr(startMs, p.tz)}${dayDiff(startMs, p.tz, anchor.tz, true)} ${p.name}`);
  $("#line").value = `Let's meet ${dayStr(startMs, anchor.tz)} for ${len}: ${bits.join(" · ")}`;

  history.replaceState(null, "", "#" + shareQuery());
}

function dayDiff(ms, tz, anchorTz, plain) {
  const a = parts(ms, anchorTz), b = parts(ms, tz);
  if (a.d === b.d) return "";
  return plain ? ` (${b.wd})` : `<span class="muted small">${b.wd}</span>`;
}

function shareQuery() {
  const q = new URLSearchParams();
  q.set("c", state.people.map((p) => [p.name, p.tz, p.ws, p.we].join("|")).join(";"));
  q.set("dur", state.dur);
  q.set("date", state.date);
  q.set("t", state.start);
  return q.toString();
}

function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }

async function copy(text, btn) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    document.body.append(ta); ta.select();
    try { document.execCommand("copy"); } catch { /* nothing else to try */ }
    ta.remove();
  }
  const old = btn.dataset.label || (btn.dataset.label = btn.textContent);
  btn.textContent = "Copied ✓";
  setTimeout(() => (btn.textContent = old), 1400);
}

// ---------- adding cities
let zones = [];
try { zones = Intl.supportedValuesOf("timeZone"); } catch { /* older browser: city list only */ }
$("#city-list").innerHTML = CITIES.map(([n, tz]) => `<option value="${esc(n)}">${esc(tz)}</option>`).join("")
  + zones.map((z) => `<option value="${esc(z)}"></option>`).join("");

function resolve(text) {
  const t = text.trim().replace(/[|;]/g, "");
  if (!t) return null;
  const lc = t.toLowerCase();
  const hit = CITIES.find(([n]) => n.toLowerCase() === lc)
    || CITIES.find(([n]) => n.toLowerCase().startsWith(lc));
  if (hit) return { name: hit[0], tz: hit[1] };
  const z = zones.find((x) => x.toLowerCase() === lc) || (t.includes("/") && validTz(t) ? t : null)
    || zones.find((x) => x.split("/").pop().replace(/_/g, " ").toLowerCase() === lc);
  if (z) return { name: z.split("/").pop().replace(/_/g, " "), tz: z };
  return null;
}

$("#add").addEventListener("submit", (e) => {
  e.preventDefault();
  const r = resolve($("#city").value);
  const msg = $("#add-msg");
  if (!r) { msg.textContent = `Couldn't find "${$("#city").value}". Try a bigger nearby city, or a zone like Europe/Berlin.`; return; }
  if (state.people.length >= 8) { msg.textContent = "Eight cities is the limit. Remove one first."; return; }
  if (state.people.some((p) => p.name === r.name && p.tz === r.tz)) { msg.textContent = `${r.name} is already on the list.`; return; }
  state.people.push({ ...r, ws: 9, we: 18 });
  msg.textContent = `Added ${r.name}.`;
  $("#city").value = "";
  state.start = null;
  save(); renderPeople(); render();
});

$("#people").addEventListener("change", (e) => {
  const sel = e.target.closest("select[data-k]");
  if (!sel) return;
  const i = +sel.closest("li").dataset.i;
  state.people[i][sel.dataset.k] = +sel.value;
  save(); render();
});
$("#people").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  const i = +b.closest("li").dataset.i;
  if (b.dataset.act === "del" && state.people.length > 1) state.people.splice(i, 1);
  if (b.dataset.act === "base") state.people.unshift(...state.people.splice(i, 1));
  state.start = null;
  save(); renderPeople(); render();
});

$("#grid").addEventListener("click", (e) => {
  const cell = e.target.closest("[data-col]");
  if (!cell) return;
  state.start = +cell.dataset.col * 60;
  render();
});
$("#suggest").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-min]");
  if (b) { state.start = +b.dataset.min; render(); }
});
$("#start").addEventListener("change", (e) => { state.start = +e.target.value; render(); });
$("#dur").addEventListener("change", (e) => { state.dur = +e.target.value; save(); render(); });
$("#date").addEventListener("change", (e) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { state.date = e.target.value; state.start = null; render(); }
});
$("#copy").addEventListener("click", (e) => copy($("#line").value, e.currentTarget));
$("#share").addEventListener("click", (e) => copy(location.href.split("#")[0] + "#" + shareQuery(), e.currentTarget));

$("#date").value = state.date;
$("#dur").value = String(state.dur);
renderPeople();
render();

// On narrow screens, scroll the grid so the chosen meeting is in view.
const sc = $(".scroller"), selTh = $("#grid th.sel");
if (sc && selTh && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = Math.max(0, selTh.offsetLeft - sc.clientWidth / 2);
