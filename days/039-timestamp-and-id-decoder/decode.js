// Pure decoding logic: no DOM, no network, no storage. Tested by decode.test.mjs.
// Every instant is a BigInt of nanoseconds since 1970-01-01T00:00:00Z.

const MS = 1_000_000n;
const MAX_MS = 8_640_000_000_000_000n; // the widest range a JS Date can hold
const GREGORIAN_100NS = 122_192_928_000_000_000n; // 1582-10-15 to 1970-01-01, in 100 ns ticks
const TWITTER_EPOCH = 1_288_834_974_657n;
const DISCORD_EPOCH = 1_420_070_400_000n;
const DAY_MS = 86_400_000;
const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

const floorDiv = (a, b) => (a % b < 0n ? a / b - 1n : a / b);
export const nsToMs = (ns) => Number(floorDiv(ns, MS));
const inRange = (ns) => { const ms = floorDiv(ns, MS); return ms <= MAX_MS && ms >= -MAX_MS; };

/* ---------- formatting ---------- */

/** ISO 8601 in UTC, keeping micro/nanoseconds only when they are not zero. */
export function isoUtc(ns) {
  const iso = new Date(nsToMs(ns)).toISOString();
  const sub = ns - floorDiv(ns, MS) * MS;
  if (!sub) return iso;
  const digits = sub.toString().padStart(6, "0");
  return iso.replace("Z", `${digits.endsWith("000") ? digits.slice(0, 3) : digits}Z`);
}

export function formatIn(ns, zone) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: zone, weekday: "short", year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).format(new Date(nsToMs(ns)));
}

export function offsetLabel(ns, zone) {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" })
    .formatToParts(new Date(nsToMs(ns))).find((p) => p.type === "timeZoneName").value;
  return name === "GMT" ? "UTC+00:00" : name.replace("GMT", "UTC");
}

export function relative(ms, now) {
  const diff = ms - now;
  let s = Math.floor(Math.abs(diff) / 1000);
  if (s < 1) return "right now";
  const units = [["year", 31_557_600], ["day", 86_400], ["hour", 3600], ["minute", 60], ["second", 1]];
  const parts = [];
  for (const [name, size] of units) {
    const n = Math.floor(s / size);
    if (n) { parts.push(`${n.toLocaleString("en-US")} ${name}${n === 1 ? "" : "s"}`); s -= n * size; }
    else if (parts.length) break; // "1 year ago", not "1 year 3 seconds ago"
    if (parts.length === 2) break;
  }
  return diff < 0 ? `${parts.join(" ")} ago` : `in ${parts.join(" ")}`;
}

/* ---------- wall clock to instant ---------- */

function utcMs(y, mo, d, h = 0, mi = 0, s = 0) {
  const date = new Date(0);
  date.setUTCFullYear(y, mo - 1, d); // Date.UTC would turn year 26 into 1926
  date.setUTCHours(h, mi, s, 0);
  return date.getTime();
}

function zoneOffset(ms, zone) {
  const p = {};
  for (const { type, value } of new Intl.DateTimeFormat("en-US", {
    timeZone: zone, year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23",
  }).formatToParts(new Date(ms))) p[type] = Number(value);
  return utcMs(p.year, p.month, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}

/** A clock reading in a zone. Says so when DST makes it happen twice or never. */
function wallToMs(wall, zone) {
  const before = zoneOffset(wall - DAY_MS, zone);
  const after = zoneOffset(wall + DAY_MS, zone);
  const fits = [...new Set([before, after])].filter((o) => zoneOffset(wall - o, zone) === o);
  if (fits.length === 2) return { ms: wall - before, note: `Clocks went back that day in ${zone}, so this time happened twice. Showing the first one.` };
  if (!fits.length) return { ms: wall - before, note: `Clocks skipped over this time in ${zone}. Showing the moment it would have been.` };
  return { ms: wall - fits[0] };
}

/* ---------- dates ---------- */

const NO_ZONE = (zone) => `No time zone in the input, so it's read as ${zone}.`;

function fromParts([y, mo, d, h, mi, s], frac, offset, zone, title) {
  const wall = utcMs(y, mo, d, h, mi, s);
  const back = new Date(wall);
  if (h > 23 || mi > 59 || s > 59 || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) {
    return { error: "That looks like a date, but it isn't a real one. Check the month, day and time." };
  }
  const notes = [];
  let ms;
  if (offset === null) {
    const r = wallToMs(wall, zone);
    ms = r.ms;
    notes.push(NO_ZONE(zone));
    if (r.note) notes.push(r.note);
  } else ms = wall - offset * 60_000;
  const ns = BigInt(ms) * MS + BigInt((frac || "").slice(0, 9).padEnd(9, "0"));
  if ((frac || "").length > 9) notes.push("Digits past nanoseconds were dropped.");
  return { kind: "date", title, ns, fields: [], notes };
}

function decodeDate(text, zone) {
  const m = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:[Tt ]+(\d{2}):(\d{2})(?::(\d{2})(?:[.,](\d+))?)?\s*(Z|z|UTC|GMT|[+-]\d{2}(?::?\d{2})?)?)?$/);
  if (m) {
    const nums = [m[1], m[2], m[3], m[4] || 0, m[5] || 0, m[6] || 0].map(Number);
    let offset = null;
    if (m[8]) {
      const o = m[8].match(/^([+-])(\d{2}):?(\d{2})?$/);
      offset = o ? (o[1] === "-" ? -1 : 1) * (Number(o[2]) * 60 + Number(o[3] || 0)) : 0;
      if (o && (Number(o[2]) > 23 || Number(o[3] || 0) > 59)) return { error: "That UTC offset isn't a real one." };
    }
    return fromParts(nums, m[7], offset, zone, m[4] ? "ISO 8601 date and time" : "ISO 8601 date");
  }
  // Email, HTTP and `date` output. Date.parse alone is far too forgiving, so ask for a month name and a year first.
  if (/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i.test(text) && /\b\d{4}\b/.test(text) && /^[\w\s,:+()-]+$/.test(text)) {
    const hasZone = /\b(GMT|UTC|Z|[ECMP][SD]T)\b|\d\s*[+-]\d{2}:?\d{2}\b/.test(text);
    const parsed = Date.parse(hasZone ? text : `${text} UTC`);
    if (Number.isNaN(parsed)) return null;
    const r = hasZone ? { ms: parsed } : wallToMs(parsed, zone);
    const notes = hasZone ? [] : [NO_ZONE(zone)];
    if (r.note) notes.push(r.note);
    return { kind: "date", title: "Written-out date", ns: BigInt(r.ms) * MS, fields: [], notes };
  }
  return null;
}

/* ---------- numbers: epochs and Snowflakes ---------- */

const UNITS = [
  ["seconds", 1_000_000_000n, 0n, 100_000_000_000n],
  ["milliseconds", MS, 100_000_000_000n, 100_000_000_000_000n],
  ["microseconds", 1000n, 100_000_000_000_000n, 100_000_000_000_000_000n],
  ["nanoseconds", 1n, 100_000_000_000_000_000n, null],
];

const SNOWFLAKES = [
  { name: "X (Twitter)", epoch: TWITTER_EPOCH, shift: 22n, since: Date.UTC(2010, 10, 4), parts: [["Datacenter", 5], ["Worker", 5], ["Sequence", 12]] },
  { name: "Discord", epoch: DISCORD_EPOCH, shift: 22n, since: Date.UTC(2015, 0, 1), parts: [["Worker", 5], ["Process", 5], ["Increment", 12]] },
  { name: "Mastodon", epoch: 0n, shift: 16n, since: Date.UTC(2016, 0, 1), parts: [["Sequence", 16]] },
];

function snowflake(n, s) {
  const bits = n.toString(2).padStart(64, "0");
  const timeBits = 64 - Number(s.shift);
  const ms = (n >> s.shift) + s.epoch;
  const segments = [{ text: bits.slice(0, timeBits), field: 0 }];
  const fields = [{ label: "Timestamp", value: (n >> s.shift).toString(), hint: s.epoch ? `ms since ${isoUtc(s.epoch * MS)}` : "ms since 1970" }];
  let at = timeBits;
  for (const [label, size] of s.parts) {
    const slice = bits.slice(at, at + size);
    segments.push({ text: slice, field: fields.length });
    fields.push({ label, value: String(parseInt(slice, 2)), hint: `${size} bits` });
    at += size;
  }
  return { kind: "snowflake", title: `${s.name} Snowflake ID`, ns: ms * MS, segments, segmentsLabel: "The number as 64 bits", fields, notes: [] };
}

function plausibility(ms, now) {
  const y = new Date(ms).getUTCFullYear();
  if (y >= 2000 && ms <= now + 366 * DAY_MS) return 3;
  return y >= 1990 && y <= 2100 ? 2 : 1;
}

function decodeNumber(raw, zone, now) {
  const text = raw.replace(/(?<=\d)[_,](?=\d)/g, "");
  const m = text.match(/^([+-]?)(\d+)(?:\.(\d+))?$/);
  if (!m || m[2].length > 30) return null;
  const n = BigInt(m[2]);
  const frac = (m[3] || "").slice(0, 9);
  const out = [];
  let usual = null;
  UNITS.forEach(([unit, mult, lo, hi]) => {
    let ns = n * mult + (frac ? (BigInt(frac) * mult) / 10n ** BigInt(frac.length) : 0n);
    if (m[1] === "-") ns = -ns;
    const isUsual = n >= lo && (hi === null || n < hi);
    if (!inRange(ns)) return;
    let score = plausibility(nsToMs(ns), now);
    if (!isUsual && score < 2) return;
    // 19-digit numbers can be nanoseconds or a Snowflake. Trailing zeros or a recent time point to a clock.
    if (unit === "nanoseconds" && score === 3 && (m[2].endsWith("000") || Math.abs(nsToMs(ns) - now) < 30 * DAY_MS)) score = 4;
    const c = { kind: "epoch", title: `Unix time in ${unit}`, ns, fields: [], notes: [], score, prior: unit === "nanoseconds" ? 5 : 0 };
    if (isUsual) usual = c;
    out.push(c);
  });
  if (!m[1] && !m[3]) {
    if (n < 1n << 63n && m[2].length >= 15) {
      SNOWFLAKES.forEach((s, i) => {
        const c = snowflake(n, s);
        const ms = nsToMs(c.ns);
        if (ms >= s.since && ms <= now + DAY_MS) out.push({ ...c, score: 3, prior: i + 1 });
      });
    }
    const d = m[2].match(/^((?:19|20)\d{2})(\d{2})(\d{2})(?:(\d{2})(\d{2})(\d{2}))?$/);
    if (d) {
      const c = fromParts(d.slice(1).map((x) => Number(x || 0)), "", null, zone, "Compact date (YYYYMMDD…)");
      if (!c.error) out.push({ ...c, score: 3, prior: -1 });
    }
  }
  if (!out.length) return { error: "That number is too big to be a time or an ID this tool knows." };
  out.sort((a, b) => b.score - a.score || a.prior - b.prior);
  if (out[0].kind === "epoch" && out[0] === usual && out[0].score === 1) out[0].notes.push("That's a long way from today. Check the digits if you expected a recent time.");
  return { candidates: out };
}

/* ---------- UUID, ULID, ObjectId ---------- */

const UUID_ABOUT = {
  1: "Time plus the machine's network address",
  2: "DCE Security, rarely used",
  3: "MD5 hash of a name, so the same name always gives the same UUID",
  4: "Random. There is no time inside",
  5: "SHA-1 hash of a name, so the same name always gives the same UUID",
  6: "Like v1, with the time reordered so it sorts",
  7: "Time first, then random, so new IDs sort last",
  8: "Custom layout. Only whoever made it knows what's inside",
};

function decodeUuid(text) {
  const m = text.match(/^(?:urn:uuid:)?\{?([0-9a-f]{8})(-?)([0-9a-f]{4})\2([0-9a-f]{4})\2([0-9a-f]{4})\2([0-9a-f]{12})\}?$/i);
  if (!m) return null;
  const hex = (m[1] + m[3] + m[4] + m[5] + m[6]).toLowerCase();
  const full = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
  const base = { kind: "uuid", fields: [], notes: [], segmentsLabel: "The UUID, piece by piece" };
  if (/^0+$/.test(hex)) return { ...base, title: "Nil UUID", notes: ["All zeros. Usually means “no value”."] };
  if (/^f+$/.test(hex)) return { ...base, title: "Max UUID", notes: ["All ones. Used as an upper bound or end marker."] };
  const version = parseInt(hex[12], 16);
  const variantOk = /[89ab]/.test(hex[16]);
  if (!variantOk || !UUID_ABOUT[version]) {
    return { ...base, title: m[2] ? "Non-standard UUID" : "32 hex characters", notes: [
      m[2] ? "It has the shape of a UUID, but the version or variant isn't one from RFC 9562."
        : "Not a standard UUID. It could be an MD5 hash or a trace ID. Neither has a time inside."] };
  }
  const fields = [];
  const segments = [];
  // Slices are positions in the hyphenated string.
  const seg = (from, to, field) => segments.push({ text: full.slice(from, to), field });
  const versionField = { label: "Version", value: String(version), hint: UUID_ABOUT[version] };
  const variantField = { label: "Variant", value: "RFC 9562", hint: "the top 2 bits of this digit" };
  let ns;
  const notes = [];
  if (version === 7) {
    const ms = BigInt(`0x${hex.slice(0, 12)}`);
    ns = ms * MS;
    fields.push({ label: "Timestamp", value: ms.toString(), hint: "ms since 1970, 48 bits" }, versionField,
      { label: "Random A", value: hex.slice(13, 16), hint: "12 bits, sometimes a counter or fraction of a ms" }, variantField,
      { label: "Random B", value: `${hex.slice(17)}`, hint: "62 bits, counting 2 from the variant digit" });
    seg(0, 13, 0); seg(13, 14); seg(14, 15, 1); seg(15, 18, 2); seg(18, 19); seg(19, 20, 3); seg(20, 23, 4); seg(23, 24); seg(24, 36, 4);
  } else if (version === 1 || version === 6) {
    const ticks = BigInt(`0x${version === 1 ? hex.slice(13, 16) + hex.slice(8, 12) + hex.slice(0, 8) : hex.slice(0, 12) + hex.slice(13, 16)}`);
    ns = (ticks - GREGORIAN_100NS) * 100n;
    const node = hex.slice(20);
    const randomNode = (parseInt(node.slice(0, 2), 16) & 1) === 1;
    fields.push({ label: "Timestamp", value: ticks.toString(), hint: "100 ns steps since 15 Oct 1582" }, versionField, variantField,
      { label: "Clock sequence", value: String(parseInt(hex.slice(16, 20), 16) & 0x3fff), hint: "14 bits, changes if the clock goes back" },
      { label: "Node", value: node.match(/../g).join(":"), hint: randomNode ? "random, not a real network address" : "looks like a network (MAC) address" });
    if (!randomNode) notes.push("The last part looks like a real network card address. v1 and v6 UUIDs can reveal which machine made them.");
    seg(0, 13, 0); seg(13, 14); seg(14, 15, 1); seg(15, 18, 0); seg(18, 19); seg(19, 20, 2); seg(20, 23, 3); seg(23, 24); seg(24, 36, 4);
  } else {
    fields.push(versionField, variantField);
    seg(0, 14); seg(14, 15, 0); seg(15, 19); seg(19, 20, 1); seg(20, 36);
    notes.push("This version has no readable time in it.");
  }
  if (!m[2]) notes.push("Hyphens added to make it easier to read. An MD5 hash or trace ID can look like this by chance.");
  return { ...base, title: `UUID version ${version}`, ns, segments, fields, notes };
}

function decodeUlid(text) {
  if (!/^[0-7][0-9A-TV-Z]{25}$/i.test(text)) return null;
  const s = text.toUpperCase().replace(/[IL]/g, "1").replace(/O/g, "0");
  const value = [...s].reduce((n, ch) => n * 32n + BigInt(CROCKFORD.indexOf(ch)), 0n);
  const ms = value >> 80n;
  const hex = value.toString(16).padStart(32, "0");
  return {
    kind: "ulid", title: "ULID", ns: ms * MS, segmentsLabel: "The ULID, piece by piece",
    segments: [{ text: s.slice(0, 10), field: 0 }, { text: s.slice(10), field: 1 }],
    fields: [
      { label: "Timestamp", value: ms.toString(), hint: "ms since 1970, 48 bits" },
      { label: "Randomness", value: hex.slice(12), hint: "80 bits, in hex" },
      { label: "As a UUID", value: hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5"), hint: "the same 128 bits, for a uuid column" },
    ],
    notes: s === text.toUpperCase() ? [] : ["Read I and L as 1 and O as 0, as the ULID alphabet asks."],
  };
}

function decodeObjectId(text) {
  if (!/^[0-9a-f]{24}$/i.test(text)) return null;
  const s = text.toLowerCase();
  const sec = BigInt(`0x${s.slice(0, 8)}`);
  return {
    kind: "objectid", title: "MongoDB ObjectId", ns: sec * 1_000_000_000n, segmentsLabel: "The ObjectId, piece by piece",
    segments: [{ text: s.slice(0, 8), field: 0 }, { text: s.slice(8, 18), field: 1 }, { text: s.slice(18), field: 2 }],
    fields: [
      { label: "Timestamp", value: sec.toString(), hint: "seconds since 1970" },
      { label: "Random", value: s.slice(8, 18), hint: "one value per process" },
      { label: "Counter", value: String(parseInt(s.slice(18), 16)), hint: "goes up by one each time" },
    ],
    notes: [],
  };
}

/* ---------- JWT ---------- */

const CLAIMS = {
  iss: "Issuer: who made it", sub: "Subject: who it's about", aud: "Audience: who it's for",
  exp: "Expires", nbf: "Not valid before", iat: "Issued at", jti: "Token ID", auth_time: "Signed in at",
  scope: "What it allows", scp: "What it allows", azp: "Client it was issued to", client_id: "Client it was issued to",
  alg: "Signing algorithm", typ: "Token type", kid: "Which key signed it", nonce: "Ties it to one sign-in",
};
const TIME_CLAIMS = ["iat", "nbf", "exp", "auth_time"];

function base64UrlJson(part) {
  const bin = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
  const value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("not an object");
  return value;
}

function claimRows(obj, times) {
  return Object.entries(obj).map(([key, value]) => ({
    label: key,
    hint: Object.hasOwn(CLAIMS, key) ? CLAIMS[key] : "",
    value: typeof value === "string" ? value : JSON.stringify(value),
    ms: times[key],
  }));
}

function decodeJwt(raw) {
  const text = raw.replace(/^(authorization:\s*)?bearer\s+/i, "").replace(/\s+/g, "");
  const parts = text.split(".");
  if (!/^[\w.=-]+$/.test(text) || (parts.length !== 3 && parts.length !== 5) || !parts[0].startsWith("ey")) return null;
  let header;
  try { header = base64UrlJson(parts[0]); } catch { return { error: "That looks like a JWT, but its header can't be read. Was part of it cut off?" }; }
  if (parts.length === 5) {
    return { kind: "jwt", title: "Encrypted JWT (JWE)", jwt: { header: claimRows(header, {}), payload: null }, fields: [],
      notes: ["The contents are encrypted. Only the header can be read without the key."] };
  }
  let payload;
  try { payload = base64UrlJson(parts[1]); } catch { return { error: "That looks like a JWT, but its payload can't be read. Was part of it cut off?" }; }
  const notes = [];
  const times = {};
  for (const key of TIME_CLAIMS) {
    const v = payload[key];
    if (v === undefined) continue;
    if (typeof v !== "number" || !Number.isFinite(v)) { notes.push(`“${key}” should be a number of seconds, but it isn't a number.`); continue; }
    if (Math.abs(v) >= 1e11) notes.push(`“${key}” looks like milliseconds. JWTs use seconds, so most libraries will read this as a date thousands of years away.`);
    const ms = v * 1000;
    if (Math.abs(ms) <= Number(MAX_MS)) times[key] = ms;
  }
  if (String(header.alg).toLowerCase() === "none") notes.push("alg is “none”: this token has no signature, so anyone could have written it.");
  if (payload.exp === undefined) notes.push("There is no “exp”, so this token never expires on its own.");
  return {
    kind: "jwt", title: "JSON Web Token (JWT)", fields: [], notes, segmentsLabel: "The token, piece by piece",
    segments: [{ text: parts[0], field: 0 }, { text: "." }, { text: parts[1], field: 1 }, { text: "." }, { text: parts[2], field: 2 }],
    segmentNames: ["Header", "Payload", "Signature"],
    jwt: { header: claimRows(header, {}), payload: claimRows(payload, times), times },
  };
}

/** Where a token is in its life, going only by its own clock claims. */
export function jwtState(times, now) {
  if (times.exp !== undefined && now >= times.exp) return { tone: "bad", text: `Expired ${relative(times.exp, now)}` };
  if (times.nbf !== undefined && now < times.nbf) return { tone: "meh", text: `Not valid yet. Starts ${relative(times.nbf, now)}` };
  if (times.exp !== undefined) return { tone: "ok", text: `Not expired. Ends ${relative(times.exp, now)}` };
  return { tone: "meh", text: "No expiry time to check" };
}

/* ---------- entry point ---------- */

/** Returns null for empty input, { error } or { candidates: [best, ...others] }. */
export function decode(input, { zone = "UTC", now = Date.now() } = {}) {
  const text = input.trim().replace(/^["'`]+|["'`,;]+$/g, "").trim();
  if (!text) return null;
  for (const fn of [decodeUuid, decodeUlid, decodeObjectId, (t) => decodeNumber(t, zone, now), decodeJwt, (t) => decodeDate(t, zone)]) {
    const r = fn(text);
    if (!r) continue;
    return r.error || r.candidates ? r : { candidates: [r] };
  }
  return { error: "Not something this tool recognises. It reads Unix times, dates, UUIDs, ULIDs, Snowflake IDs, ObjectIds and JWTs, one at a time." };
}

/* ---------- fresh samples for the example buttons ---------- */

const randomHex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
const b64url = (obj) => btoa(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export const SAMPLES = {
  "Unix time": (now) => String(Math.floor(now / 1000)),
  "ISO date": (now) => new Date(now).toISOString(),
  "UUIDv7": (now) => {
    const h = now.toString(16).padStart(12, "0");
    const r = randomHex(10);
    return `${h.slice(0, 8)}-${h.slice(8)}-7${r.slice(0, 3)}-${"89ab"[parseInt(r[3], 16) & 3]}${r.slice(4, 7)}-${r.slice(8, 20)}`;
  },
  "ULID": (now) => {
    let n = (BigInt(now) << 80n) | BigInt(`0x${randomHex(10)}`);
    let s = "";
    for (let i = 0; i < 26; i++) { s = CROCKFORD[Number(n & 31n)] + s; n >>= 5n; }
    return s;
  },
  "Snowflake": () => "175928847299117063", // the worked example in Discord's developer docs
  "JWT": (now) => {
    const iat = Math.floor(now / 1000) - 600;
    return `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url({ iss: "https://auth.example.com", sub: "demo-user", aud: "demo-api", scope: "read:things", iat, exp: iat + 3600 })}.${b64url("not a real signature")}`;
  },
};
