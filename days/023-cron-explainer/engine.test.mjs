// Run: node days/023-cron-explainer/engine.test.mjs
import assert from "node:assert/strict";
import { parse, describe, nextRuns, CronError, fromWallClock } from "./engine.js";

let passed = 0;
const test = (name, fn) => {
  try { fn(); passed++; } catch (e) { console.error(`FAIL ${name}\n`, e); process.exitCode = 1; }
};
const say = (e) => describe(parse(e));
const iso = (ms) => new Date(ms).toISOString().slice(0, 16);
const runs = (e, opts) => nextRuns(parse(e), opts).runs.map(iso);

// ---- parsing ----
test("expands steps, ranges, lists, names", () => {
  const f = parse("*/15 9-17 1,15 jan-mar MON-FRI").fields;
  assert.deepEqual(f.minute.values, [0, 15, 30, 45]);
  assert.deepEqual(f.hour.values, [9, 10, 11, 12, 13, 14, 15, 16, 17]);
  assert.deepEqual(f.dom.values, [1, 15]);
  assert.deepEqual(f.month.values, [1, 2, 3]);
  assert.deepEqual(f.dow.values, [1, 2, 3, 4, 5]);
});
test("dow 7 is Sunday", () => assert.deepEqual(parse("0 0 * * 7").fields.dow.values, [0]));
test("dow 5-7 wraps to Sunday", () => assert.deepEqual(parse("0 0 * * 5-7").fields.dow.values, [0, 5, 6]));
test("macros", () => assert.equal(parse("@daily").expr, "0 0 * * *"));
test("value with step runs to the end", () => assert.deepEqual(parse("5/20 * * * *").fields.minute.values, [5, 25, 45]));
test("WED is a name, not Quartz W", () => assert.deepEqual(parse("0 0 * * WED").fields.dow.values, [3]));

const throws = (e, re) => assert.throws(() => parse(e), (err) => err instanceof CronError && re.test(err.message));
test("errors: field count", () => throws("* * * *", /5 fields/));
test("errors: 6 fields", () => throws("0 0 9 * * *", /Quartz/));
test("errors: out of range", () => throws("60 * * * *", /out of range/));
test("errors: backwards range", () => throws("0 17-9 * * *", /backwards/));
test("errors: bad step", () => throws("*/0 * * * *", /step/));
test("errors: Quartz L", () => throws("0 0 L * *", /Quartz/));
test("errors: reboot", () => throws("@reboot", /no schedule/));
test("errors: junk", () => throws("0 0 * * funday", /valid day of week/));

// ---- descriptions ----
const cases = {
  "* * * * *": "Every minute.",
  "*/5 * * * *": "Every 5 minutes.",
  "0 * * * *": "Every hour, on the hour.",
  "30 * * * *": "At minute 30 past every hour.",
  "0 9 * * *": "At 09:00, every day.",
  "30 9 * * 1-5": "At 09:30, on weekdays.",
  "0 0 1 * *": "At 00:00, on the 1st of every month.",
  "0 0 1 1 *": "At 00:00, on January 1.",
  "0 6 15 6,12 *": "At 06:00, on the 15th, in June and December.",
  "0 9,17 * * *": "At 09:00 and 17:00, every day.",
  "*/15 9-17 * * 1-5": "Every 15 minutes, between 09:00 and 17:59, on weekdays.",
  "0 */2 * * *": "At the top of the hour, every 2 hours.",
  "0 0 * * 0,6": "At 00:00, on weekends.",
  "0 0 1 * 1": "At 00:00, on the 1st of the month, or on any Monday.",
  "23 0-20/2 * * *": "At minute 23 past the hour, in every 2nd hour from 00:00 through 20:00.",
  "0-10 3 * * *": "At minutes 0 through 10 past the hour, during the 03:00 hour.",
  "0 12 * */3 *": "At 12:00, every 3rd month.",
};
for (const [e, want] of Object.entries(cases)) test(`describe ${e}`, () => assert.equal(say(e), want));

// ---- next runs ----
const from = Date.UTC(2026, 10, 29, 10, 7); // Sun 29 Nov 2026 10:07 UTC
test("every 15 min in UTC", () => assert.deepEqual(runs("*/15 * * * *", { fromMs: from, count: 3 }),
  ["2026-11-29T10:15", "2026-11-29T10:30", "2026-11-29T10:45"]));
test("weekday 9am in UTC skips the weekend", () => assert.deepEqual(runs("0 9 * * 1-5", { fromMs: from, count: 2 }),
  ["2026-11-30T09:00", "2026-12-01T09:00"]));
test("9am New York in winter is 14:00 UTC", () => assert.deepEqual(runs("0 9 * * *", { fromMs: from, tz: "America/New_York", count: 1 }),
  ["2026-11-29T14:00"]));
test("Kolkata half-hour offset", () => assert.deepEqual(runs("0 9 * * *", { fromMs: from, tz: "Asia/Kolkata", count: 1 }),
  ["2026-11-30T03:30"]));
test("dom OR dow", () => assert.deepEqual(runs("0 0 1 * 1", { fromMs: from, count: 3 }),
  ["2026-11-30T00:00", "2026-12-01T00:00", "2026-12-07T00:00"]));
test("Feb 30 never runs", () => {
  const p = parse("0 0 30 2 *");
  assert.equal(nextRuns(p, { fromMs: from }).runs.length, 0);
  assert.match(p.warnings.join(" "), /never runs/);
});
test("Feb 29 finds leap year", () => assert.deepEqual(runs("0 0 29 2 *", { fromMs: from, count: 1 }), ["2028-02-29T00:00"]));
test("DST spring-forward skips 02:30 in New York", () => {
  const r = nextRuns(parse("30 2 * * *"), { fromMs: Date.UTC(2027, 2, 13, 12), tz: "America/New_York", count: 2 });
  assert.deepEqual(r.runs.map(iso), ["2027-03-15T06:30", "2027-03-16T06:30"]);
  assert.equal(r.skipped.length, 1);
});
test("DST fall-back picks the first 01:30", () => {
  assert.equal(iso(fromWallClock(2026, 11, 1, 1, 30, "America/New_York")), "2026-11-01T05:30");
});

console.log(`${passed} tests passed${process.exitCode ? ", some failed" : ""}`);
