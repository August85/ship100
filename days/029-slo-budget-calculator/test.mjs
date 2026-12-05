// node test.mjs: checks the SLO math against known values. `node test.mjs yaml` prints the rules for 99.9% / 30d.
import assert from "node:assert/strict";
import { errorBudget, budgetSeconds, alertRows, standing, fmtDur, fmtPct, promDur, promRules } from "./slo.js";

if (process.argv[2] === "yaml") { console.log(promRules(99.9, 30, 'http_requests_total{code=~"5.."}', "http_requests_total")); process.exit(0); }

assert.equal(errorBudget(99.9), 0.001);
assert.equal(errorBudget(99.95), 0.0005);
assert.equal(errorBudget(99.999), 0.00001);

// classic downtime table
assert.equal(fmtDur(budgetSeconds(99.9, 30)), "43m 12s");
assert.equal(fmtDur(budgetSeconds(99.99, 30)), "4m 19s");
assert.equal(fmtDur(budgetSeconds(99.999, 30)), "25.9s");
assert.equal(fmtDur(budgetSeconds(99, 7)), "1h 40m 48s");
assert.equal(fmtDur(budgetSeconds(99.9, 365.25)), "8h 45m 58s");
assert.equal(fmtDur(budgetSeconds(99.9999, 1)), "86 ms");
assert.equal(fmtDur(budgetSeconds(90, 30)), "3d");

// SRE Workbook table: 30-day window gives burn rates 14.4, 6 and 1
const r = alertRows(99.9, 30);
assert.deepEqual(r.map((x) => Number(x.burn.toFixed(2))), [14.4, 6, 1]);
assert.equal(Number(r[0].threshold.toFixed(5)), 0.0144);
assert.equal(Math.round(r[0].exhaustH * 60), 50 * 60); // 720h / 14.4 = 50h
assert.equal(Math.round(r[0].detectH * 3600), 52); // 1h * 1.44% ≈ 52s during a total outage
// 28-day window rescales
assert.equal(Number(alertRows(99.9, 28)[0].burn.toFixed(2)), 13.44);
// low SLOs: the fast page can't fire (needs >100% errors)
assert.equal(alertRows(90, 30)[0].possible, false);
// short windows: 3-day ticket rule doesn't fit a 2-day SLO
assert.equal(alertRows(99.9, 2)[2].fits, false);

// standing
const s1 = standing(99.9, 30, 15, 0.25 * 2592);
assert.equal(s1.status, "ok");
assert.equal(Number(s1.pace.toFixed(2)), 0.5);
const s2 = standing(99.9, 30, 10, 0.5 * 2592);
assert.equal(s2.status, "fast");
assert.equal(Number(s2.outDay.toFixed(2)), 20);
assert.equal(standing(99.9, 30, 10, 3000).status, "out");

assert.equal(fmtPct(0.001), "0.1%");
assert.equal(fmtPct(0.0144), "1.44%");
assert.equal(fmtPct(0.000144), "0.0144%");
assert.equal(promDur(5 / 60), "5m");
assert.equal(promDur(72), "3d");

const y = promRules(99.9, 30, "err", "tot", "checkout-api");
assert.match(y, /alert: Checkout_apiErrorBudgetBurnPage/);
assert.match(y, /sum\(rate\(err\[1h\]\)\) \/ sum\(rate\(tot\[1h\]\)\) > \(14\.4 \* 0\.001\)/);
assert.match(y, /rate\(err\[3d\]\)/);
assert.doesNotMatch(promRules(90, 30, "e", "t"), /\[1h\]/);

console.log("ok");
