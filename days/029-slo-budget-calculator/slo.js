// Pure SLO math for Day 29. No DOM here, so test.mjs can import it in Node.

export const DAY = 86400;
export const YEAR_DAYS = 365.25;

// Multiwindow, multi-burn-rate policy from the Google SRE Workbook (ch. 5, "Alerting on SLOs").
// Each rule fires when `budget` of the whole window's error budget has been spent within `long` hours,
// confirmed by a `short` window (1/12 of the long one) so the alert resets quickly once things recover.
export const POLICY = [
  { severity: "Page", budget: 0.02, long: 1, short: 5 / 60 },
  { severity: "Page", budget: 0.05, long: 6, short: 0.5 },
  { severity: "Ticket", budget: 0.1, long: 72, short: 6 },
];

/** Error-budget fraction for an SLO given as a percentage, e.g. 99.9 -> 0.001 (float noise removed). */
export function errorBudget(slo) {
  return Number(((100 - slo) / 100).toPrecision(10));
}

/** Allowed bad seconds in a window of `days`. */
export function budgetSeconds(slo, days) {
  return errorBudget(slo) * days * DAY;
}

/** One row per alert rule for the given SLO and window. */
export function alertRows(slo, days, policy = POLICY) {
  const eb = errorBudget(slo);
  const windowH = days * 24;
  return policy.map((p) => {
    const burn = (p.budget * windowH) / p.long;
    const threshold = burn * eb; // error ratio that trips the alert
    const fits = p.long <= windowH; // a 3-day rule makes no sense in a 1-day window
    const possible = threshold < 1; // above 100% errors the alert can never fire
    return {
      ...p,
      burn,
      threshold,
      fits,
      possible,
      exhaustH: windowH / burn, // how long the whole budget lasts at this burn rate
      detectH: possible ? p.long * threshold : Infinity, // time to fire during a total outage
    };
  });
}

/**
 * Where you stand part-way through the window.
 * elapsedDays: days into the window; usedSec: bad seconds (or equivalent) so far.
 */
export function standing(slo, days, elapsedDays, usedSec) {
  const budget = budgetSeconds(slo, days);
  const used = budget > 0 ? usedSec / budget : Infinity;
  const pace = elapsedDays > 0 ? used / (elapsedDays / days) : 0; // average burn rate so far
  const remainingSec = budget - usedSec;
  let status = "ok";
  if (used >= 1) status = "out";
  else if (pace > 1) status = "fast";
  // Day the budget runs out if the current pace holds (from the start of the window).
  const outDay = pace > 0 ? days / pace : Infinity;
  const perDayLeft = days > elapsedDays ? Math.max(0, remainingSec) / (days - elapsedDays) : 0;
  return { budget, used, pace, remainingSec, status, outDay, perDayLeft };
}

/** "43m 12s", "8h 45m 58s", "3d 1h", "25.9s", "86 ms". */
export function fmtDur(sec) {
  if (!Number.isFinite(sec)) return "∞";
  if (sec <= 0) return "0s";
  if (sec < 1) return `${Math.round(sec * 1000)} ms`;
  if (sec < 60) return `${sec < 10 ? Number(sec.toFixed(2)) : Number(sec.toFixed(1))}s`;
  let s = Math.round(sec);
  const units = [["d", DAY], ["h", 3600], ["m", 60], ["s", 1]];
  const parts = [];
  for (const [u, n] of units) {
    const v = Math.floor(s / n);
    s -= v * n;
    if (v || parts.length) parts.push([v, u]);
  }
  // keep the three most significant units, drop trailing zeros
  const out = parts.slice(0, 3);
  while (out.length > 1 && out[out.length - 1][0] === 0) out.pop();
  return out.map(([v, u]) => v + u).join(" ");
}

/** Hours as a Prometheus range: 5m, 30m, 1h, 6h, 3d. */
export function promDur(hours) {
  const m = Math.round(hours * 60);
  if (m % 1440 === 0) return `${m / 1440}d`;
  if (m % 60 === 0) return `${m / 60}h`;
  return `${m}m`;
}

/** Short human duration for alert windows: "5 min", "1 h", "3 days". */
export function fmtWindow(hours) {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (hours >= 48 && hours % 24 === 0) return `${hours / 24} days`;
  return `${Number(hours.toFixed(1))} h`;
}

export function fmtRate(x) {
  return Number(x.toFixed(x < 10 ? 2 : 1)).toString();
}

/** Percentage with as many decimals as needed (max 4): 0.1%, 1.44%, 0.0144%. */
export function fmtPct(fraction) {
  const p = fraction * 100;
  if (p === 0) return "0%";
  const digits = p >= 10 ? 1 : p >= 1 ? 2 : Math.min(4, 1 - Math.floor(Math.log10(p)) + 1);
  return `${Number(p.toFixed(digits))}%`;
}

/** Prometheus alerting rules for the policy. errSel / totalSel are counter selectors. */
export function promRules(slo, days, errSel, totalSel, name = "api") {
  const eb = errorBudget(slo);
  const rows = alertRows(slo, days).filter((r) => r.fits && r.possible);
  const ratio = (w) => `sum(rate(${errSel}[${w}])) / sum(rate(${totalSel}[${w}]))`;
  const cond = (r) =>
    [`(`, `  ${ratio(promDur(r.long))} > (${fmtRate(r.burn)} * ${eb})`, `and`, `  ${ratio(promDur(r.short))} > (${fmtRate(r.burn)} * ${eb})`, `)`];
  const pad = (lines) => lines.map((l) => "          " + l).join("\n");
  const groups = {};
  for (const r of rows) (groups[r.severity] ||= []).push(r);
  const safe = name.replace(/[^A-Za-z0-9_]/g, "_") || "api";
  const title = safe.charAt(0).toUpperCase() + safe.slice(1);
  let y = `# SLO ${slo}% over ${days} days; error budget ${eb}\n# Multiwindow, multi-burn-rate alerts (Google SRE Workbook, ch. 5)\ngroups:\n  - name: ${safe}-slo-burn\n    rules:\n`;
  for (const [sev, rs] of Object.entries(groups)) {
    const desc = rs.map((r) => `${fmtPct(r.budget)} of budget in ${promDur(r.long)}`).join(" or ");
    y += `      - alert: ${title}ErrorBudgetBurn${sev}\n        expr: |\n${pad(rs.flatMap((r, i) => (i ? ["or", ...cond(r)] : cond(r))))}\n        labels:\n          severity: ${sev.toLowerCase()}\n        annotations:\n          summary: "${safe} is burning its error budget (${desc})"\n`;
  }
  if (!rows.length) y += "      # No rule can fire for this SLO and window: every threshold is above 100% errors or longer than the window.\n";
  return y;
}
