// node --test decode.test.mjs   (known values from RFC 9562, the ULID spec, Discord's docs and Wikipedia)
import test from "node:test";
import assert from "node:assert/strict";
import { decode, isoUtc, jwtState, relative, SAMPLES } from "./decode.js";

const now = Date.UTC(2026, 11, 21, 14);
const LA = "America/Los_Angeles";
const run = (s, zone = "UTC") => decode(s, { zone, now });
const best = (s, zone) => { const r = run(s, zone); assert.ok(r.candidates, `${s}: ${r.error}`); return r.candidates[0]; };
const is = (s, title, iso, zone) => { const c = best(s, zone); assert.match(c.title, title); assert.equal(c.ns === undefined ? undefined : isoUtc(c.ns), iso); return c; };
const field = (c, label) => c.fields.find((f) => f.label === label).value;

test("epochs by size", () => {
  is("1700000000", /seconds/, "2023-11-14T22:13:20.000Z");
  is("1700000000123", /milliseconds/, "2023-11-14T22:13:20.123Z");
  is("1700000000123456", /microseconds/, "2023-11-14T22:13:20.123456Z");
  is("1700000000123456000", /nanoseconds/, "2023-11-14T22:13:20.123456Z");
  is("1700000000.5", /seconds/, "2023-11-14T22:13:20.500Z");
  is("1_700_000_000", /seconds/, "2023-11-14T22:13:20.000Z");
  is("0", /seconds/, "1970-01-01T00:00:00.000Z");
  is("-1", /seconds/, "1969-12-31T23:59:59.000Z");
  is("-0.0005", /seconds/, "1969-12-31T23:59:59.999500Z");
});
test("compact dates", () => {
  is("20261221", /Compact/, "2026-12-21T00:00:00.000Z");
  is("20261221060000", /Compact/, "2026-12-21T14:00:00.000Z", LA);
});
test("ISO dates", () => {
  is("2026-12-21T06:00:00-08:00", /ISO/, "2026-12-21T14:00:00.000Z");
  is("2026-12-21 06:00:00.123456789Z", /ISO/, "2026-12-21T06:00:00.123456789Z");
  is("2026-12-21T06:00", /ISO/, "2026-12-21T14:00:00.000Z", LA);
  is("2026-07-01", /ISO/, "2026-07-01T07:00:00.000Z", LA);
  for (const bad of ["2026-02-30", "2026-13-01", "2026-12-21T25:00:00Z"]) assert.ok(run(bad).error);
});
test("daylight saving edges", () => {
  assert.match(is("2026-11-01T01:30:00", /ISO/, "2026-11-01T08:30:00.000Z", LA).notes.join(), /twice/);
  assert.match(is("2026-03-08T02:30:00", /ISO/, "2026-03-08T10:30:00.000Z", LA).notes.join(), /skipped/);
});
test("written-out dates", () => {
  is("Mon, 21 Dec 2026 06:00:00 GMT", /Written/, "2026-12-21T06:00:00.000Z");
  is("Mon Dec 21 06:00:00 PST 2026", /Written/, "2026-12-21T14:00:00.000Z");
  is("21 Dec 2026 06:00:00", /Written/, "2026-12-21T14:00:00.000Z", LA);
});
test("UUIDs from RFC 9562", () => {
  is("C232AB00-9414-11EC-B3C8-9F6BDECED846", /version 1/, "2022-02-22T19:22:22.000Z");
  is("1EC9414C-232A-6B00-B3C8-9F6BDECED846", /version 6/, "2022-02-22T19:22:22.000Z");
  is("017F22E2-79B0-7CC3-98C4-DC0C0C07398F", /version 7/, "2022-02-22T19:22:22.000Z");
  is("{017f22e279b07cc398c4dc0c0c07398f}", /version 7/, "2022-02-22T19:22:22.000Z");
  is("919108f7-52d1-4320-9bac-f847db4148a8", /version 4/, undefined);
  is("00000000-0000-0000-0000-000000000000", /Nil/, undefined);
  is("d41d8cd98f00b204e9800998ecf8427e", /32 hex|UUID/, undefined);
});
test("segments always rebuild the ID", () => {
  for (const s of ["c232ab00-9414-11ec-b3c8-9f6bdeced846", "017f22e2-79b0-7cc3-98c4-dc0c0c07398f", "919108f7-52d1-4320-9bac-f847db4148a8", "01ARZ3NDEKTSV4RRFFQ69G5FAV", "507f1f77bcf86cd799439011"])
    assert.equal(best(s).segments.map((x) => x.text).join(""), s);
});
test("ULID and ObjectId", () => {
  is("01ARZ3NDEKTSV4RRFFQ69G5FAV", /ULID/, "2016-07-30T23:54:10.259Z");
  is("507f1f77bcf86cd799439011", /ObjectId/, "2012-10-17T21:13:27.000Z");
});
test("Snowflakes", () => {
  const all = run("175928847299117063").candidates;
  const d = all.find((c) => /Discord/.test(c.title));
  assert.equal(isoUtc(d.ns), "2016-04-30T11:18:25.796Z");
  assert.deepEqual([field(d, "Worker"), field(d, "Process"), field(d, "Increment")], ["1", "0", "7"]);
  const t = is("1541815603606036480", /Twitter/, "2022-06-28T16:07:40.105Z");
  assert.equal(Number(field(t, "Datacenter")) * 32 + Number(field(t, "Worker")), 378);
  assert.ok(run("1541815603606036480").candidates.some((c) => /nanoseconds/.test(c.title)));
});
const jwt = (h, p) => `${Buffer.from(JSON.stringify(h)).toString("base64url")}.${Buffer.from(JSON.stringify(p)).toString("base64url")}.c2ln`;
test("JWT", () => {
  const c = best(`Bearer ${jwt({ alg: "HS256" }, { sub: "Zoë", exp: now / 1000 + 60 })}`);
  assert.equal(c.jwt.payload[0].value, "Zoë");
  assert.equal(jwtState(c.jwt.times, now).tone, "ok");
  assert.equal(jwtState(c.jwt.times, now + 60_000).tone, "bad");
  assert.match(best(jwt({ alg: "none" }, { exp: now })).notes.join(), /milliseconds.*none/s);
  assert.ok(run("eyJhbGciOi.eyJ.x").error);
});
test("junk is refused, empty is quiet", () => {
  assert.equal(run("  "), null);
  for (const s of ["hello world", "march of 2026 penguins", "1.2.3", "9".repeat(29)]) assert.ok(run(s).error, s);
});
test("relative", () => {
  assert.equal(relative(now - 90_000, now), "1 minute 30 seconds ago");
  assert.equal(relative(now + 2 * 86_400_000, now), "in 2 days");
});
test("samples decode to the moment they were made", () => {
  for (const [name, make] of Object.entries(SAMPLES)) {
    const c = best(make(now));
    if (name !== "Snowflake" && name !== "JWT") assert.equal(Number(c.ns / 1_000_000n), now, name);
  }
});
