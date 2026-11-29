// Cron Explainer engine: parse a standard 5-field cron expression,
// describe it in English, and find the next runs in any IANA time zone.
// No dependencies. Works in the browser and in Node (see engine.test.mjs).

export const FIELDS = [
  { key: "minute", label: "Minute", min: 0, max: 59 },
  { key: "hour", label: "Hour", min: 0, max: 23 },
  { key: "dom", label: "Day of month", min: 1, max: 31 },
  { key: "month", label: "Month", min: 1, max: 12,
    names: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"] },
  { key: "dow", label: "Day of week", min: 0, max: 7,
    names: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] },
];

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const MACROS = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

export class CronError extends Error {
  constructor(message, field) { super(message); this.field = field; }
}

function toNumber(token, f) {
  const t = token.toUpperCase();
  if (f.names) {
    const i = f.names.indexOf(t);
    if (i >= 0) return i + (f.key === "month" ? 1 : 0);
  }
  if (!/^\d+$/.test(t)) {
    const hint = f.names ? ` Use a number or a name like ${f.names[0]}.` : "";
    throw new CronError(`"${token}" isn't a valid ${f.label.toLowerCase()} value.${hint}`, f.key);
  }
  const n = Number(t);
  if (n < f.min || n > f.max) {
    throw new CronError(`${f.label} ${n} is out of range (${f.min}–${f.max}).`, f.key);
  }
  return n;
}

// Parse one field into { values: sorted unique ints, any: bool, parts: [...] }.
export function parseField(raw, f) {
  if (raw === "") throw new CronError(`${f.label} is empty.`, f.key);
  const set = new Set();
  const parts = [];
  let any = false;
  for (const piece of raw.split(",")) {
    if (piece === "") throw new CronError(`${f.label} has an empty item in its list ("${raw}").`, f.key);
    const [rangePart, stepPart, extra] = piece.split("/");
    if (extra !== undefined) throw new CronError(`${f.label}: "${piece}" has more than one "/".`, f.key);
    let step = 1;
    if (stepPart !== undefined) {
      if (!/^\d+$/.test(stepPart) || Number(stepPart) === 0) {
        throw new CronError(`${f.label}: step "/${stepPart}" must be a whole number above 0.`, f.key);
      }
      step = Number(stepPart);
    }
    let lo, hi, kind;
    if (rangePart === "*" || rangePart === "?") {
      if (rangePart === "?" && f.key !== "dom" && f.key !== "dow") {
        throw new CronError(`"?" is only allowed in day of month or day of week.`, f.key);
      }
      lo = f.min; hi = f.key === "dow" ? 6 : f.max; kind = "star";
      if (step === 1) any = true;
    } else if (rangePart.includes("-")) {
      const [a, b, more] = rangePart.split("-");
      if (more !== undefined || a === "" || b === "") {
        throw new CronError(`${f.label}: "${rangePart}" isn't a valid range.`, f.key);
      }
      lo = toNumber(a, f); hi = toNumber(b, f); kind = "range";
      if (f.key === "dow" && hi === 7 && lo > 0) hi = 7; // e.g. 5-7 = Fri..Sun
      if (lo > hi) throw new CronError(`${f.label}: range ${a}-${b} goes backwards.`, f.key);
    } else {
      lo = toNumber(rangePart, f);
      hi = stepPart !== undefined ? (f.key === "dow" ? 6 : f.max) : lo;
      kind = stepPart !== undefined ? "from" : "value";
    }
    for (let v = lo; v <= hi; v += step) set.add(f.key === "dow" && v === 7 ? 0 : v);
    parts.push({ kind, lo, hi, step });
  }
  const values = [...set].sort((a, b) => a - b);
  // A field that covers every value is effectively "*", e.g. "0-59" or "*/1".
  const full = f.key === "dow" ? 7 : f.max - f.min + 1;
  return { raw, values, any: any || values.length === full, star: any, parts };
}

export function parse(input) {
  const text = String(input ?? "").trim().replace(/\s+/g, " ");
  if (!text) throw new CronError("Type a cron expression, for example 0 9 * * 1-5.");
  const warnings = [];
  let expr = text;
  let macro = null;
  if (text.startsWith("@")) {
    const key = text.toLowerCase();
    if (key === "@reboot") {
      throw new CronError("@reboot runs once when the cron daemon starts. It has no schedule to show.");
    }
    if (!MACROS[key]) throw new CronError(`Unknown shortcut "${text}". Try @hourly, @daily, @weekly, @monthly or @yearly.`);
    macro = key;
    expr = MACROS[key];
  }
  const tokens = expr.split(" ");
  if (tokens.length === 6 || tokens.length === 7) {
    throw new CronError(`That has ${tokens.length} fields. Standard cron has 5 (minute hour day month weekday). ` +
      `6 or 7 fields usually means Quartz/Spring cron with seconds${tokens.length === 7 ? " and a year" : ""}; drop the seconds field to check it here.`);
  }
  if (tokens.length !== 5) {
    throw new CronError(`Cron needs 5 fields (minute hour day month weekday). This has ${tokens.length}.`);
  }
  const fields = {};
  FIELDS.forEach((f, i) => {
    const raw = tokens[i];
    const quartz = (f.key === "dom" && /[LW#]/i.test(raw)) || (f.key === "dow" && /#|\dL|^L$/i.test(raw));
    if (quartz) {
      throw new CronError(`${f.label}: L, W and # are Quartz extensions that standard cron doesn't support.`, f.key);
    }
    fields[f.key] = parseField(raw, f);
  });
  if (tokens.includes("?")) warnings.push(`"?" is a Quartz habit. Standard cron reads it as "*".`);
  // Days of month that can never happen in the chosen months.
  if (!fields.dom.any && !fields.month.any) {
    const maxDay = Math.max(...fields.month.values.map((m) => [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]));
    if (fields.dom.values.every((d) => d > maxDay) && fields.dow.any) {
      warnings.push(`None of those months has a day ${fields.dom.values.join(", ")}, so this never runs.`);
    } else if (fields.month.values.length === 1 && fields.month.values[0] === 2 && fields.dom.values.includes(29) && fields.dom.values.length === 1) {
      warnings.push("February 29 only exists in leap years, so this runs once every four years.");
    }
  }
  if (!fields.dom.any && !fields.dow.any) {
    warnings.push("Both day of month and day of week are set. Cron runs when either one matches, not both.");
  }
  return { input: text, expr, macro, fields, warnings };
}

// ---------- English description ----------

function ordinal(n) {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
const pad = (n) => String(n).padStart(2, "0");

export function joinList(items, word = "and") {
  if (items.length <= 1) return items.join("");
  if (items.length === 2) return `${items[0]} ${word} ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, ${word} ${items[items.length - 1]}`;
}

function nameOf(key, v) {
  if (key === "month") return MONTHS[v - 1];
  if (key === "dow") return DAYS[v % 7];
  if (key === "dom") return ordinal(v);
  if (key === "hour") return `${pad(v)}:00`;
  return String(v);
}

// Describe one list item of a field, e.g. "every 15th minute", "9 through 17".
function describePart(p, key, unit) {
  const name = (v) => nameOf(key, v);
  const f = FIELDS.find((x) => x.key === key);
  const top = key === "dow" ? 6 : f.max;
  if (p.kind === "star") return p.step === 1 ? `every ${unit}` : `every ${ordinal(p.step)} ${unit}`;
  if (p.kind === "value") return name(p.lo);
  if (p.kind === "from") {
    return `every ${ordinal(p.step)} ${unit} from ${name(p.lo)}${p.hi === top ? "" : ` through ${name(p.hi)}`}`;
  }
  if (p.step === 1 && key === "minute") return `minutes ${p.lo} through ${p.hi}`;
  if (p.step === 1) return `${name(p.lo)} through ${name(p.hi === 7 && key === "dow" ? 0 : p.hi)}`;
  return `every ${ordinal(p.step)} ${unit} from ${name(p.lo)} through ${name(p.hi)}`;
}

function describeField(field, key, unit) {
  return joinList(field.parts.map((p) => describePart(p, key, unit)));
}

function describeTime(m, h) {
  // Few concrete times: list them as clock times.
  if (!m.any && !h.any && m.values.length * h.values.length <= 6) {
    const times = [];
    for (const hh of h.values) for (const mm of m.values) times.push(`${pad(hh)}:${pad(mm)}`);
    return `At ${joinList(times)}`;
  }
  if (m.any && h.any) return "Every minute";
  // Every N minutes, every hour.
  const onlyStep = (fld) => fld.parts.length === 1 && fld.parts[0].kind === "star" && fld.parts[0].step > 1;
  let minutePart;
  if (m.any) minutePart = "Every minute";
  else if (onlyStep(m)) minutePart = `Every ${m.parts[0].step} minutes`;
  else if (m.values.length === 1 && m.values[0] === 0) minutePart = "At the top of the hour";
  else if (m.parts.every((p) => p.kind === "value")) {
    minutePart = `At minute${m.values.length > 1 ? "s" : ""} ${joinList(m.values.map(String))} past the hour`;
  } else minutePart = `At ${describeField(m, "minute", "minute")} past the hour`;

  if (h.any) {
    if (minutePart === "At the top of the hour") return "Every hour, on the hour";
    if (!m.any && !onlyStep(m) && minutePart.endsWith("past the hour")) {
      return minutePart.replace("past the hour", "past every hour");
    }
    return minutePart;
  }
  let hourPart;
  if (onlyStep(h)) hourPart = `every ${h.parts[0].step} hours`;
  else if (h.parts.length === 1 && h.parts[0].kind === "range" && h.parts[0].step === 1) {
    hourPart = `between ${pad(h.parts[0].lo)}:00 and ${pad(h.parts[0].hi)}:59`;
  } else if (h.parts.every((p) => p.kind === "value")) {
    hourPart = `during the ${joinList(h.values.map((v) => `${pad(v)}:00`))} hour${h.values.length > 1 ? "s" : ""}`;
  } else hourPart = `in ${describeField(h, "hour", "hour")}`;
  if (m.values.length === 1 && h.parts.every((p) => p.kind === "value")) {
    // Single minute, many explicit hours: list times.
    return `At ${joinList(h.values.map((v) => `${pad(v)}:${pad(m.values[0])}`))}`;
  }
  if (minutePart === "At the top of the hour") return `At the top of the hour, ${hourPart}`;
  return `${minutePart}, ${hourPart}`;
}

function describeDays(dom, month, dow) {
  const out = [];
  if (dow.any && dom.values.length === 1 && month.values.length === 1 && dom.parts[0].kind === "value" && month.parts[0].kind === "value") {
    return `on ${MONTHS[month.values[0] - 1]} ${dom.values[0]}`;
  }
  const domText = dom.any ? "" : `on the ${describeField(dom, "dom", "day")}`.replace("on the every", "every");
  const dowText = dow.any ? "" : (() => {
    const t = describeField(dow, "dow", "day of the week");
    if (dow.values.join() === "1,2,3,4,5") return "on weekdays";
    if (dow.values.join() === "0,6") return "on weekends";
    return t.startsWith("every") ? t : `on ${t}`;
  })();
  if (domText && dowText) out.push(`${domText.replace(/^on the/, "on the")} of the month, or ${dowText.replace(/^on /, "on any ")}`);
  else if (domText) out.push(`${domText}${month.any ? " of every month" : ""}`);
  else if (dowText) out.push(dowText);
  if (!month.any) {
    const t = describeField(month, "month", "month");
    out.push(t.startsWith("every") ? t : `in ${t}`);
  }
  return out.join(", ");
}

export function describe(parsed) {
  const { minute, hour, dom, month, dow } = parsed.fields;
  let s = describeTime(minute, hour);
  const days = describeDays(dom, month, dow);
  if (days) s += `, ${days}`;
  else if (!minute.any || !hour.any) {
    if (!/hour|minute/i.test(s)) s += ", every day";
  }
  return s.replace("on the every", "every") + ".";
}

// ---------- Time zones ----------

const fmtCache = new Map();
function partsFormatter(tz) {
  if (!fmtCache.has(tz)) {
    fmtCache.set(tz, new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", second: "numeric",
    }));
  }
  return fmtCache.get(tz);
}

export function isValidTimeZone(tz) {
  try { partsFormatter(tz); return true; } catch { return false; }
}

// Wall-clock fields of an instant in a time zone.
export function wallClock(ms, tz) {
  const o = {};
  for (const p of partsFormatter(tz).formatToParts(new Date(ms))) o[p.type] = p.value;
  return { y: +o.year, mo: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, s: +o.second };
}

function offsetMs(ms, tz) {
  const w = wallClock(ms, tz);
  return Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s) - Math.floor(ms / 1000) * 1000;
}

// Instant for a wall-clock time in tz. Returns null for times skipped by a DST jump.
// For repeated times (DST fall back) returns the first one.
export function fromWallClock(y, mo, d, h, mi, tz) {
  const naive = Date.UTC(y, mo - 1, d, h, mi);
  const candidates = new Set([naive - offsetMs(naive - 864e5 / 2, tz), naive - offsetMs(naive + 864e5 / 2, tz), naive - offsetMs(naive, tz)]);
  const hits = [...candidates].filter((ms) => {
    const w = wallClock(ms, tz);
    return w.y === y && w.mo === mo && w.d === d && w.h === h && w.mi === mi;
  }).sort((a, b) => a - b);
  return hits.length ? hits[0] : null;
}

// ---------- Next runs ----------

function dayMatches(f, y, mo, d) {
  if (!f.month.values.includes(mo)) return false;
  const wd = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
  const domOk = f.dom.values.includes(d);
  const dowOk = f.dow.values.includes(wd);
  if (f.dom.any && f.dow.any) return true;
  if (f.dom.any) return dowOk;
  if (f.dow.any) return domOk;
  return domOk || dowOk; // Vixie cron: either matches when both are restricted.
}

// Next `count` run instants (ms) strictly after `fromMs`, with the schedule read in time zone `tz`.
// Looks at most `years` ahead. Times skipped by DST are counted in `skipped`.
export function nextRuns(parsed, { fromMs = Date.now(), tz = "UTC", count = 10, years = 5 } = {}) {
  const f = parsed.fields;
  const runs = [];
  const skipped = [];
  const start = wallClock(fromMs, tz);
  let day = Date.UTC(start.y, start.mo - 1, start.d);
  const lastDay = day + Math.round(years * 365.25) * 864e5;
  for (; day <= lastDay && runs.length < count; day += 864e5) {
    const dt = new Date(day);
    const y = dt.getUTCFullYear(), mo = dt.getUTCMonth() + 1, d = dt.getUTCDate();
    if (!dayMatches(f, y, mo, d)) continue;
    for (const h of f.hour.values) {
      for (const mi of f.minute.values) {
        const ms = fromWallClock(y, mo, d, h, mi, tz);
        if (ms === null) {
          if (Date.UTC(y, mo - 1, d, h, mi) > Date.UTC(start.y, start.mo - 1, start.d, start.h, start.mi)) {
            skipped.push({ y, mo, d, h, mi });
          }
          continue;
        }
        if (ms <= fromMs) continue;
        runs.push(ms);
        if (runs.length >= count) break;
      }
      if (runs.length >= count) break;
    }
  }
  runs.sort((a, b) => a - b);
  return { runs, skipped: skipped.slice(0, 3) };
}

// Human gap like "in 3 h 12 min".
export function relative(ms, nowMs) {
  let mins = Math.round((ms - nowMs) / 60000);
  if (mins < 1) return "in under a minute";
  const d = Math.floor(mins / 1440); mins -= d * 1440;
  const h = Math.floor(mins / 60); mins -= h * 60;
  if (d >= 2) return `in ${d} days${h ? ` ${h} h` : ""}`;
  const bits = [];
  if (d) bits.push(`${d} day`);
  if (h) bits.push(`${h} h`);
  if (mins && !d) bits.push(`${mins} min`);
  return `in ${bits.join(" ")}`;
}
