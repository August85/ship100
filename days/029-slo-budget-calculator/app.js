// SLO Budget Calculator: Day 29 of Ship 100.
// Plain ES module, no build step. State lives in the URL hash so a link reproduces the view.
import {
  DAY, YEAR_DAYS, errorBudget, budgetSeconds, alertRows, standing,
  fmtDur, fmtWindow, fmtRate, fmtPct, promRules,
} from "./slo.js";

const $ = (s) => document.querySelector(s);
const SLO_PRESETS = [99, 99.5, 99.9, 99.95, 99.99, 99.999];
const WIN_PRESETS = [7, 28, 30, 90];
const SEL_KEY = "ship100-d29-selectors";
const DEFAULT_SEL = { err: 'http_requests_total{job="api",code=~"5.."}', tot: 'http_requests_total{job="api"}', svc: "api" };

const el = {
  slo: $("#slo"), win: $("#win"), rps: $("#rps"), elapsed: $("#elapsed"), used: $("#used"),
  errSel: $("#errSel"), totSel: $("#totSel"), svc: $("#svc"),
};

// ---------- state ----------
function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  return {
    slo: p.get("slo") ?? "99.9",
    win: p.get("w") ?? "30",
    rps: p.get("rps") ?? "",
    elapsed: p.get("d") ?? "",
    used: p.get("m") ?? "",
  };
}
function writeHash(s) {
  const p = new URLSearchParams({ slo: s.slo, w: s.win });
  if (s.rps) p.set("rps", s.rps);
  if (s.elapsed) p.set("d", s.elapsed);
  if (s.used) p.set("m", s.used);
  history.replaceState(null, "", "#" + p.toString());
}
function loadSel() {
  try { return { ...DEFAULT_SEL, ...JSON.parse(localStorage.getItem(SEL_KEY) || "{}") }; } catch { return { ...DEFAULT_SEL }; }
}
function saveSel() {
  try { localStorage.setItem(SEL_KEY, JSON.stringify({ err: el.errSel.value, tot: el.totSel.value, svc: el.svc.value })); } catch { /* storage blocked: fine */ }
}

// ---------- chips ----------
function chips(host, values, fmt, input) {
  host.innerHTML = "";
  for (const v of values) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = fmt(v);
    b.dataset.v = v;
    b.addEventListener("click", () => { input.value = v; render(); });
    host.append(b);
  }
}
function markChips(host, value) {
  for (const b of host.children) b.setAttribute("aria-pressed", String(Number(b.dataset.v) === value));
}

// ---------- helpers ----------
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const num = (input) => (input.value.trim() === "" ? NaN : Number(input.value));
function days(n) { return `${Number(n.toFixed(1))} day${n === 1 ? "" : "s"}`; }

// Colours for each line, matched in CSS (.l-page, .l-page2, .l-ticket, .l-steady)
function lineClass(r) {
  if (r.severity === "Ticket") return "l-ticket";
  return r.long <= 1 ? "l-page" : "l-page2";
}

// ---------- chart ----------
function chart(slo, nDays, rows, now) {
  const W = Math.max(300, Math.min(760, $("#chart").clientWidth || 640)), H = W < 500 ? 230 : 270, L = 44, R = 14, T = 14, B = 32;
  const x = (d) => L + (d / nDays) * (W - L - R);
  const y = (f) => T + (1 - f) * (H - T - B);
  const steps = [1, 2, 3, 5, 7, 10, 14, 15, 30, 60, 90];
  const step = steps.find((s) => s >= nDays / 6) ?? Math.ceil(nDays / 6);
  let g = "";
  for (const f of [0, 0.25, 0.5, 0.75, 1]) {
    g += `<line class="grid-l" x1="${L}" x2="${W - R}" y1="${y(f)}" y2="${y(f)}"/>`;
    g += `<text class="ax" x="${L - 8}" y="${y(f) + 4}" text-anchor="end">${f * 100}%</text>`;
  }
  for (let d = 0; d <= nDays + 1e-9; d += step) {
    g += `<text class="ax" x="${x(d)}" y="${H - B + 18}" text-anchor="middle">${d}</text>`;
  }
  g += `<text class="ax" x="${W - R}" y="${H - 2}" text-anchor="end">day of window</text>`;

  // one line per distinct burn rate, plus a steady 1× line
  const lines = [{ burn: 1, cls: "l-steady", name: "Steady 1×: budget lasts exactly the window" }];
  for (const r of rows) {
    if (!r.fits || !r.possible) continue;
    const same = lines.find((l) => Math.abs(l.burn - r.burn) < 0.005);
    const name = `${r.severity} ${fmtRate(r.burn)}×: ${fmtPct(r.budget)} in ${fmtWindow(r.long)}, ${r.burn < 1 ? "budget outlasts the window" : `budget gone in ${fmtDur(r.exhaustH * 3600)}`}`;
    if (same) { same.name = name; same.cls = lineClass(r); }
    else lines.push({ burn: r.burn, cls: lineClass(r), name });
  }
  lines.sort((a, b) => b.burn - a.burn);
  let paths = "";
  for (const l of lines) {
    const endD = Math.min(nDays, nDays / l.burn);
    const endF = Math.max(0, 1 - l.burn);
    paths += `<line class="ln ${l.cls}" x1="${x(0)}" y1="${y(1)}" x2="${x(endD)}" y2="${y(endF)}"><title>${esc(l.name)}</title></line>`;
    if (endF === 0) paths += `<circle class="dot ${l.cls}" cx="${x(endD)}" cy="${y(0)}" r="4"><title>${esc(l.name)}</title></circle>`;
  }
  // where you are now
  if (now) {
    const { elapsed, st } = now;
    const f = Math.max(0, 1 - st.used);
    const cx = x(Math.min(elapsed, nDays));
    paths += `<line class="ln l-now" x1="${x(0)}" y1="${y(1)}" x2="${cx}" y2="${y(f)}"/>`;
    if (st.used < 1 && st.pace > 0) {
      const endD = Math.min(nDays, st.outDay);
      const endF = Math.max(0, 1 - st.pace * (endD / nDays));
      paths += `<line class="ln l-now proj" x1="${cx}" y1="${y(f)}" x2="${x(endD)}" y2="${y(endF)}"/>`;
    }
    paths += `<circle class="dot l-now" cx="${cx}" cy="${y(f)}" r="5.5"><title>Now: ${fmtPct(st.used)} used on day ${Number(elapsed.toFixed(1))}</title></circle>`;
    lines.push({ cls: "l-now", name: `You: ${fmtRate(st.pace)}× pace so far` });
  }
  $("#chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${g}${paths}</svg>`;
  $("#legend").innerHTML = lines.map((l) => `<li><span class="sw ${l.cls}"></span>${esc(l.name)}</li>`).join("");
  $("#chart").setAttribute("aria-label", `Error budget burn-down for ${slo}% over ${nDays} days. ` + lines.map((l) => l.name).join(". "));
}

// ---------- render ----------
function render() {
  let slo = num(el.slo), nDays = num(el.win);
  const sloOk = slo >= 50 && slo < 100;
  const winOk = nDays >= 1 && nDays <= 366;
  el.slo.setAttribute("aria-invalid", String(!sloOk));
  el.win.setAttribute("aria-invalid", String(!winOk));
  if (!sloOk) slo = 99.9;
  if (!winOk) nDays = 30;
  markChips($("#sloChips"), slo);
  markChips($("#winChips"), nDays);

  const eb = errorBudget(slo);
  const budget = budgetSeconds(slo, nDays);
  $("#sBudget").textContent = fmtDur(budget);
  $("#sBudgetSub").textContent = `every ${days(nDays)} at ${slo}%`;
  $("#sDay").textContent = fmtDur(budget / nDays);
  $("#sEb").textContent = fmtPct(eb);
  const rps = num(el.rps);
  if (rps > 0) {
    const total = rps * nDays * DAY;
    $("#sEbSub").textContent = `≈ ${compact.format(total * eb)} failed of ${compact.format(total)} requests`;
  } else {
    $("#sEbSub").textContent = "of requests may fail";
  }

  // alerts
  const rows = alertRows(slo, nDays);
  $("#alertBody").innerHTML = rows.map((r) => {
    const head = `<th scope="row"><span class="tag ${r.severity === "Page" ? "page" : "ticket"}">${r.severity}</span></th>
      <td>${fmtPct(r.budget)}</td><td class="nw">${fmtWindow(r.long)} + ${fmtWindow(r.short)}</td>`;
    if (!r.fits) return `<tr class="off">${head}<td colspan="4">Skip: the long window is longer than a ${days(nDays)} SLO window.</td></tr>`;
    if (!r.possible) return `<tr class="off">${head}<td>${fmtRate(r.burn)}×</td><td colspan="3">Never fires: would need ${fmtPct(r.threshold)} errors. At ${slo}% even a full outage only burns ${fmtRate(1 / eb)}×.</td></tr>`;
    return `<tr>${head}<td><strong>${fmtRate(r.burn)}×</strong></td><td><code>${fmtPct(r.threshold)}</code></td><td>${fmtDur(r.detectH * 3600)}</td><td>${r.burn < 1 ? "Outlasts the window" : fmtDur(r.exhaustH * 3600)}</td></tr>`;
  }).join("");

  // prometheus
  $("#yaml").textContent = promRules(slo, nDays, el.errSel.value.trim() || DEFAULT_SEL.err, el.totSel.value.trim() || DEFAULT_SEL.tot, el.svc.value.trim() || DEFAULT_SEL.svc);

  // where you are now
  const elapsed = num(el.elapsed), usedMin = num(el.used);
  let now = null;
  const v = $("#verdict");
  v.className = "verdict";
  if (elapsed >= 0 && usedMin >= 0) {
    if (elapsed > nDays) {
      v.textContent = `The window is only ${days(nDays)} long.`;
      v.classList.add("bad");
    } else {
      const st = standing(slo, nDays, elapsed, usedMin * 60);
      now = { elapsed, st };
      const through = fmtPct(elapsed / nDays);
      if (st.status === "out") {
        v.innerHTML = `<strong>Budget gone.</strong> You've used ${fmtPct(st.used)} of it ${through} of the way through. ${fmtDur(-st.remainingSec)} over. Freeze risky changes and spend the time on reliability.`;
        v.classList.add("bad");
      } else if (st.status === "fast") {
        v.innerHTML = `<strong>Burning ${fmtRate(st.pace)}× too fast.</strong> ${fmtPct(st.used)} used, ${through} of the way through. At this pace it runs out on day ${Number(st.outDay.toFixed(1))} of ${nDays}. To finish inside the SLO, keep it under ${fmtDur(st.perDayLeft)} a day from here.`;
        v.classList.add("warn");
      } else {
        v.innerHTML = `<strong>On track.</strong> ${fmtPct(st.used)} used, ${through} of the way through (${fmtRate(st.pace)}× pace). ${fmtDur(st.remainingSec)} left, about ${fmtDur(st.perDayLeft)} a day for the rest of the window.`;
        v.classList.add("good");
      }
    }
  } else {
    v.textContent = "";
  }

  chart(slo, nDays, rows, now);

  // reference tables
  const periods = [["Day", 1], ["Week", 7], ["28 days", 28], ["Month (30 d)", 30], ["Quarter", YEAR_DAYS / 4], ["Year", YEAR_DAYS]];
  $("#periodBody").innerHTML = periods.map(([n, d]) => `<tr${Math.abs(d - nDays) < 1e-9 ? ' class="cur"' : ""}><th scope="row">${n}</th><td>${fmtDur(budgetSeconds(slo, d))}</td></tr>`).join("");
  const nines = [...new Set([90, 95, ...SLO_PRESETS, 99.9999, slo])].sort((a, b) => a - b);
  $("#ninesBody").innerHTML = nines.map((s) => `<tr${s === slo ? ' class="cur"' : ""}><th scope="row">${s}%</th><td>${fmtDur(budgetSeconds(s, nDays))}</td></tr>`).join("");

  writeHash({ slo: el.slo.value.trim(), win: el.win.value.trim(), rps: el.rps.value.trim(), elapsed: el.elapsed.value.trim(), used: el.used.value.trim() });
}

// ---------- boot ----------
const s = readHash();
el.slo.value = s.slo; el.win.value = s.win; el.rps.value = s.rps; el.elapsed.value = s.elapsed; el.used.value = s.used;
const sel = loadSel();
el.errSel.value = sel.err; el.totSel.value = sel.tot; el.svc.value = sel.svc;
chips($("#sloChips"), SLO_PRESETS, (v) => `${v}%`, el.slo);
chips($("#winChips"), WIN_PRESETS, (v) => `${v} days`, el.win);
for (const i of [el.slo, el.win, el.rps, el.elapsed, el.used]) i.addEventListener("input", render);
for (const i of [el.errSel, el.totSel, el.svc]) i.addEventListener("input", () => { saveSel(); render(); });
window.addEventListener("hashchange", () => {
  const h = readHash();
  el.slo.value = h.slo; el.win.value = h.win; el.rps.value = h.rps; el.elapsed.value = h.elapsed; el.used.value = h.used;
  render();
});
$("#copy").addEventListener("click", async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText($("#yaml").textContent); b.textContent = "Copied"; }
  catch { b.textContent = "Select and copy"; }
  setTimeout(() => (b.textContent = "Copy YAML"), 1500);
});
let rt;
window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 120); });
render();

