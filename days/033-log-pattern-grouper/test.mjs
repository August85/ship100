// node test.mjs  — checks parsing, masking and grouping.
import assert from "node:assert/strict";
import { mask, parseLine, groupLog, sortGroups } from "./group.js";
import { sampleLog } from "./sample.js";

let n = 0;
const t = (name, fn) => { fn(); n++; console.log("ok", name); };

t("mask ids and numbers", () => {
  assert.equal(mask("GET /api/cart/48213 200 in 35ms"), "GET /api/cart/<n> <n> in <n>ms");
  assert.equal(mask("job 3f2b9c1e-8a4d-4f1e-9b2a-0c6d7e8f9a1b failed"), "job <uuid> failed");
  assert.equal(mask("connect 10.0.3.44:8080 refused"), "connect <ip> refused");
  assert.equal(mask("[req-8f3a2c] done"), "[<id>] done");
  assert.equal(mask("commit 9fceb02d0ae598e95dc970b74767f19372d61af8"), "commit <hex>");
  assert.equal(mask('user "alice" not found'), 'user "<str>" not found');
  assert.equal(mask("ids 1, 2, 3, 4"), "ids <n>…");
  assert.equal(mask("http2 utf8 v2 ok"), "http2 utf8 v2 ok");
});

t("parse common formats", () => {
  let p = parseLine("2026-12-15T06:00:01.123Z ERROR db down");
  assert.deepEqual([p.ts, p.level, p.message], ["2026-12-15T06:00:01.123Z", "ERROR", "db down"]);
  p = parseLine("Dec 15 06:00:01 host sshd[123]: Failed password for root");
  assert.equal(p.ts, "Dec 15 06:00:01");
  p = parseLine("E1215 06:00:01.123456    1 controller.go:114] sync failed");
  assert.equal(p.level, "ERROR");
  p = parseLine('{"level":"warn","time":"2026-12-15T06:00:00Z","msg":"disk 91% full"}');
  assert.deepEqual([p.level, p.message], ["WARN", "disk 91% full"]);
  p = parseLine('{"level":50,"msg":"boom"}');
  assert.equal(p.level, "ERROR");
  p = parseLine("time=2026-12-15T06:00:00Z level=info msg=started");
  assert.equal(p.level, "INFO");
  p = parseLine("[warning] low memory");
  assert.equal(p.level, "WARN");
  p = parseLine("java.lang.IllegalStateException: closed");
  assert.equal(p.level, "ERROR");
  p = parseLine("0 errors, 2 info notes");
  assert.equal(p.level, "OTHER");
});

t("stack traces stay with their entry", () => {
  const r = groupLog("ERROR boom\n    at a (x.js:1:1)\n    at b (y.js:2:2)\nINFO fine");
  assert.equal(r.entryCount, 2);
  assert.match(r.groups[0].examples[0].text, /at b/);
});

t("sample: the new error stands out with a baseline", () => {
  const r = groupLog(sampleLog(), { baseline: sampleLog({ withIncident: false, seed: 3 }) });
  const sorted = sortGroups(r.groups, "standout");
  assert.ok(r.groups.length < 15, `too many groups: ${r.groups.length}\n${r.groups.map((g) => g.pattern).join("\n")}`);
  assert.match(sorted[0].pattern, /Cannot read properties/);
  assert.equal(sorted[0].isNew, true);
  assert.equal(r.groups.filter((g) => g.isNew).length, 1, r.groups.filter((g) => g.isNew).map((g) => g.pattern).join("\n"));
});

t("sample: stands out without a baseline too", () => {
  const sorted = sortGroups(groupLog(sampleLog()).groups, "standout");
  assert.match(sorted[0].pattern, /Cannot read properties/);
});

if (process.argv[2] === "show") {
  for (const g of sortGroups(groupLog(sampleLog()).groups, "count")) console.log(String(g.count).padStart(4), g.level.padEnd(5), g.pattern);
}
console.log(`${n} passed`);
