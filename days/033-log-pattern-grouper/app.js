// Log Pattern Grouper: Day 33 of Ship 100.
// Plain ES module, no build step. Everything runs locally; the last input is kept in localStorage.
import { LEVELS, groupLog, sortGroups, toMarkdown } from "./group.js";
import { sampleLog } from "./sample.js";

const $ = (s) => document.querySelector(s);
const logEl = $("#log"), baseEl = $("#base"), out = $("#out");
const PAGE = 150;
const KEY = "ship100.logGrouper";

const state = { result: null, hidden: new Set(), sort: "standout", q: "", showAll: false };

const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* full or blocked: fine */ } },
};

function esc(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}
// Pattern with masked tokens shown as chips.
function patternHtml(p) {
  return esc(p).replace(/&lt;(\w+)&gt;(…?)/g, '<span class="mask">$1$2</span>');
}

function spark(bins, level) {
  const max = Math.max(...bins);
  const w = 3, gap = 1, h = 18;
  const bars = bins.map((v, i) => {
    if (!v) return "";
    const bh = Math.max(2, Math.round((v / max) * h));
    return `<rect x="${i * (w + gap)}" y="${h - bh}" width="${w}" height="${bh}"/>`;
  }).join("");
  return `<svg class="spark lv-${level}" viewBox="0 0 ${bins.length * (w + gap)} ${h}" preserveAspectRatio="none" aria-hidden="true">${bars}</svg>`;
}

function run() {
  const text = logEl.value;
  store.set({ log: text.length < 1_500_000 ? text : "", base: baseEl.value.length < 1_500_000 ? baseEl.value : "" });
  if (!text.trim()) { out.hidden = true; state.result = null; return; }
  state.result = groupLog(text, { baseline: baseEl.value });
  state.showAll = false;
  render();
}

function visible() {
  const q = state.q.toLowerCase();
  return sortGroups(state.result.groups, state.sort)
    .filter((g) => !state.hidden.has(g.level) && (!q || g.pattern.toLowerCase().includes(q)));
}

function render() {
  const r = state.result;
  out.hidden = false;
  const newCount = r.groups.filter((g) => g.isNew).length;
  const once = r.groups.filter((g) => g.count === 1).length;
  $("#stats").innerHTML =
    `<b>${r.lineCount.toLocaleString()}</b> lines → <b>${r.entryCount.toLocaleString()}</b> entries → <b>${r.groups.length.toLocaleString()}</b> patterns` +
    ` · ${once} seen once` + (r.hasBaseline ? ` · <b class="tag new">${newCount} new</b> vs baseline` : "");

  const max = Math.max(1, ...Object.values(r.levelCounts));
  $("#hist").innerHTML = LEVELS.filter((l) => r.levelCounts[l]).map((l) => {
    const c = r.levelCounts[l];
    const pats = r.groups.filter((g) => g.level === l).length;
    return `<button type="button" class="hbar" data-level="${l}" aria-pressed="${!state.hidden.has(l)}">
      <span class="hl">${l}</span>
      <span class="htrack"><span class="hfill lv-${l}" style="width:${(c / max) * 100}%"></span></span>
      <span class="hn">${c.toLocaleString()} <span class="muted">· ${pats} pattern${pats === 1 ? "" : "s"}</span></span>
    </button>`;
  }).join("");

  const list = visible();
  const shown = state.showAll ? list : list.slice(0, PAGE);
  $("#groups").innerHTML = shown.length ? shown.map((g) => `
    <li class="group${g.isNew ? " is-new" : ""}">
      <details>
        <summary>
          <span class="lvl lv-${g.level}">${g.level}</span>
          <span class="count" title="${g.count} occurrences">×${g.count.toLocaleString()}</span>
          <span class="pat">${patternHtml(g.pattern)}</span>
          <span class="badges">${g.isNew ? '<b class="tag new">new</b>' : ""}${g.count === 1 ? '<b class="tag once">once</b>' : ""}</span>
          ${spark(g.spark, g.level)}
        </summary>
        <div class="detail">
          <p class="muted small">Line ${g.firstLine}${g.lastLine !== g.firstLine ? `–${g.lastLine}` : ""}${g.firstTs ? ` · first ${esc(g.firstTs)}` : ""}${g.count > 1 && g.lastTs && g.lastTs !== g.firstTs ? ` · last ${esc(g.lastTs)}` : ""}</p>
          ${g.examples.map((e) => `<pre><span class="ln">${e.line}</span>${esc(e.text)}</pre>`).join("")}
          <button type="button" class="small-btn" data-copy="${esc(g.pattern)}">Copy pattern</button>
        </div>
      </details>
    </li>`).join("") : '<li class="muted empty">No patterns match the filter.</li>';
  const more = $("#more");
  more.hidden = state.showAll || list.length <= PAGE;
  more.textContent = `Show all ${list.length.toLocaleString()}`;
}

async function copy(text, btn) {
  const old = btn.textContent;
  try { await navigator.clipboard.writeText(text); btn.textContent = "Copied"; }
  catch { btn.textContent = "Copy failed"; }
  setTimeout(() => (btn.textContent = old), 1200);
}

let timer;
const later = () => { clearTimeout(timer); timer = setTimeout(run, 250); };
logEl.addEventListener("input", later);
baseEl.addEventListener("input", later);

$("#sample").addEventListener("click", () => {
  logEl.value = sampleLog();
  baseEl.value = sampleLog({ withIncident: false, seed: 3 });
  $("#baseDetails").open = true;
  state.hidden.clear();
  run();
  out.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
});
$("#clear").addEventListener("click", () => { logEl.value = ""; baseEl.value = ""; state.hidden.clear(); run(); logEl.focus(); });

async function loadFile(f) {
  if (!f) return;
  logEl.value = await f.text();
  run();
}
$("#file").addEventListener("change", (e) => loadFile(e.target.files[0]));
logEl.addEventListener("dragover", (e) => e.preventDefault());
logEl.addEventListener("drop", (e) => { e.preventDefault(); loadFile(e.dataTransfer.files[0]); });

$("#hist").addEventListener("click", (e) => {
  const b = e.target.closest(".hbar");
  if (!b) return;
  const l = b.dataset.level;
  state.hidden.has(l) ? state.hidden.delete(l) : state.hidden.add(l);
  render();
  $(`.hbar[data-level="${l}"]`).focus();
});
$("#sort").addEventListener("change", (e) => { state.sort = e.target.value; render(); });
$("#q").addEventListener("input", (e) => { state.q = e.target.value; render(); });
$("#more").addEventListener("click", () => { state.showAll = true; render(); });
$("#copy").addEventListener("click", (e) => copy(toMarkdown(visible()), e.currentTarget));
$("#groups").addEventListener("click", (e) => {
  const b = e.target.closest("[data-copy]");
  if (b) copy(b.dataset.copy, b);
});

const saved = store.get();
if (saved.log) {
  logEl.value = saved.log;
  baseEl.value = saved.base || "";
  if (saved.base) $("#baseDetails").open = true;
  run();
}
