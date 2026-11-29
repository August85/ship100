// Cron Explainer: Day 23 of Ship 100.
// Plain ES module, no build step. Everything runs in the browser.
import { parse, describe, nextRuns, relative, isValidTimeZone, FIELDS, CronError, DAYS, MONTHS, joinList } from "./engine.js";

const $ = (s) => document.querySelector(s);
const exprEl = $("#expr"), tokensEl = $("#tokens"), saidEl = $("#said"), warnEl = $("#warnings");
const tzMode = $("#tzmode"), tzOther = $("#tzother"), tzOtherWrap = $("#tzotherwrap");
const runsEl = $("#runs"), fieldsEl = $("#fields"), tzNote = $("#tznote"), skippedEl = $("#skipped");

const LOCAL_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
$("#th-local").textContent = `Your time (${LOCAL_TZ.replace(/_/g, " ")})`;

const EXAMPLES = [
  ["*/5 * * * *", "every 5 min"],
  ["0 9 * * 1-5", "weekdays 9am"],
  ["*/15 9-17 * * 1-5", "work hours"],
  ["0 0 * * *", "nightly"],
  ["30 2 * * 0", "Sunday 02:30"],
  ["0 0 1 * *", "monthly"],
  ["0 0 1 * 1", "1st or Monday"],
  ["0 0 30 2 *", "never"],
];
const exWrap = $(".examples");
for (const [e, title] of EXAMPLES) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = e; b.title = title; b.dataset.expr = e;
  b.addEventListener("click", () => { exprEl.value = e; update(); exprEl.focus(); });
  exWrap.append(b);
}

// Time zone list for "Other…".
try {
  const list = Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : [];
  $("#tzlist").append(...list.map((z) => Object.assign(document.createElement("option"), { value: z })));
} catch { /* older browsers: free text still works */ }

// Restore from the URL hash first, then from localStorage.
const store = {
  get(k) { try { return localStorage.getItem(`cron-explainer:${k}`); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(`cron-explainer:${k}`, v); } catch { /* private mode */ } },
};
const hash = new URLSearchParams(location.hash.slice(1));
const savedExpr = hash.get("cron") ?? store.get("expr");
if (savedExpr) exprEl.value = savedExpr;
const savedTz = hash.get("tz") ?? store.get("tz");
if (!savedTz || savedTz === "UTC" || !(savedTz === "local" || isValidTimeZone(savedTz))) tzMode.value = "UTC";
else if (savedTz === "local" || savedTz === LOCAL_TZ) tzMode.value = "local";
else { tzMode.value = "other"; tzOther.value = savedTz; }

function scheduleTz() {
  if (tzMode.value === "UTC") return "UTC";
  if (tzMode.value === "local") return LOCAL_TZ;
  const z = tzOther.value.trim();
  return z && isValidTimeZone(z) ? z : null;
}

const fmtCache = new Map();
function fmt(ms, tz) {
  if (!fmtCache.has(tz)) {
    fmtCache.set(tz, new Intl.DateTimeFormat(undefined, {
      timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }));
  }
  return fmtCache.get(tz).format(new Date(ms));
}

function renderTokens(raw, errField) {
  tokensEl.replaceChildren();
  if (raw.trim().startsWith("@")) return;
  const toks = raw.trim().split(/\s+/).filter(Boolean);
  toks.slice(0, 7).forEach((t, i) => {
    const f = FIELDS[i];
    const d = document.createElement("div");
    d.className = "tok" + (!f || errField === f.key ? " err" : "");
    const c = document.createElement("code"); c.textContent = t;
    const s = document.createElement("span"); s.textContent = f ? f.label : "extra";
    d.append(c, s);
    tokensEl.append(d);
  });
}

function meaning(f, field) {
  if (field.any) return f.key === "dow" ? "any day of the week" : f.key === "dom" ? "any day" : `every ${f.label.toLowerCase()}`;
  const vals = field.values;
  const show = (v) => f.key === "month" ? MONTHS[v - 1] : f.key === "dow" ? DAYS[v] : String(v);
  if (vals.length > 12) return `${vals.length} values: ${vals.slice(0, 6).map(show).join(", ")} … ${show(vals[vals.length - 1])}`;
  return joinList(vals.map(show));
}

function renderFields(parsed) {
  fieldsEl.replaceChildren();
  for (const f of FIELDS) {
    const field = parsed?.fields[f.key];
    const tr = document.createElement("tr");
    const cells = [f.label, field ? field.raw : "", field ? meaning(f, field) : ""];
    cells.forEach((text, i) => {
      const td = document.createElement("td");
      if (i === 1) { const c = document.createElement("code"); c.textContent = text; td.append(c); } else td.textContent = text;
      tr.append(td);
    });
    fieldsEl.append(tr);
  }
}

function emptyRow(text) {
  const tr = document.createElement("tr"); tr.className = "empty";
  const td = document.createElement("td"); td.colSpan = 4; td.textContent = text;
  tr.append(td); runsEl.replaceChildren(tr);
}

let current = null;

function renderRuns() {
  skippedEl.hidden = true;
  const tz = scheduleTz();
  if (!current) { emptyRow("Fix the expression to see runs."); tzNote.textContent = ""; return; }
  if (!tz) { emptyRow("Pick a valid time zone, like Europe/Berlin or Asia/Kolkata."); tzNote.textContent = ""; return; }
  tzNote.textContent = tz === "UTC"
    ? "Read in UTC, like GitHub Actions, AWS EventBridge and most hosted schedulers."
    : `Read in ${tz.replace(/_/g, " ")}, like a server whose clock is set to that zone.`;
  const now = Date.now();
  const { runs, skipped } = nextRuns(current, { fromMs: now, tz, count: 10 });
  if (!runs.length) { emptyRow("No runs in the next 5 years."); return; }
  runsEl.replaceChildren(...runs.map((ms, i) => {
    const tr = document.createElement("tr");
    [String(i + 1), fmt(ms, LOCAL_TZ), fmt(ms, "UTC"), relative(ms, now)].forEach((t, j) => {
      const td = document.createElement("td"); td.textContent = t;
      if (j === 3) td.className = "rel";
      tr.append(td);
    });
    return tr;
  }));
  if (skipped.length) {
    const s = skipped[0], p = (n) => String(n).padStart(2, "0");
    skippedEl.hidden = false;
    skippedEl.textContent = `Heads up: ${p(s.h)}:${p(s.mi)} on ${s.y}-${p(s.mo)}-${p(s.d)} doesn't exist in ${tz} (clocks jump forward), so that run is skipped here. Some cron daemons run it right after the jump instead.`;
  }
}

function update() {
  const raw = exprEl.value;
  warnEl.replaceChildren(); warnEl.hidden = true;
  for (const b of exWrap.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.expr === raw.trim()));
  try {
    current = parse(raw);
    exprEl.classList.remove("bad"); exprEl.removeAttribute("aria-invalid");
    saidEl.className = "said";
    saidEl.textContent = (current.macro ? `${current.macro} = ${current.expr}. ` : "") + describe(current);
    if (current.warnings.length) {
      warnEl.hidden = false;
      warnEl.append(...current.warnings.map((w) => Object.assign(document.createElement("li"), { textContent: w })));
    }
    renderTokens(raw, null);
  } catch (e) {
    if (!(e instanceof CronError)) throw e;
    current = null;
    exprEl.classList.add("bad"); exprEl.setAttribute("aria-invalid", "true");
    saidEl.className = "said error";
    saidEl.textContent = e.message;
    renderTokens(raw, e.field);
  }
  renderFields(current);
  renderRuns();
  const tzVal = tzMode.value === "other" ? tzOther.value.trim() : tzMode.value;
  store.set("expr", raw.trim());
  store.set("tz", tzVal);
  history.replaceState(null, "", `#${new URLSearchParams({ cron: raw.trim(), tz: tzVal })}`);
}

exprEl.addEventListener("input", update);
tzMode.addEventListener("change", () => {
  tzOtherWrap.hidden = tzMode.value !== "other";
  if (tzMode.value === "other") tzOther.focus();
  update();
});
tzOther.addEventListener("input", update);
tzOtherWrap.hidden = tzMode.value !== "other";

$("#share").addEventListener("click", async () => {
  const msg = $("#copied");
  try { await navigator.clipboard.writeText(location.href); msg.textContent = "Link copied."; }
  catch { msg.textContent = "Copy the address bar to share."; }
  setTimeout(() => { msg.textContent = ""; }, 2500);
});

// Keep "in 3 min" fresh.
setInterval(renderRuns, 30_000);
update();
