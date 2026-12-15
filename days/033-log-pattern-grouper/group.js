// Log grouping core. Pure functions, no DOM, so `node test.mjs` can run it.

export const LEVELS = ["FATAL", "ERROR", "WARN", "INFO", "DEBUG", "TRACE", "OTHER"];
const WEIGHT = { FATAL: 6, ERROR: 5, WARN: 3, INFO: 1, DEBUG: 0.6, TRACE: 0.4, OTHER: 1 };

const ALIASES = {
  FATAL: "FATAL", CRITICAL: "FATAL", CRIT: "FATAL", EMERG: "FATAL", ALERT: "FATAL", PANIC: "FATAL",
  ERROR: "ERROR", ERR: "ERROR", SEVERE: "ERROR",
  WARNING: "WARN", WARN: "WARN",
  INFO: "INFO", NOTICE: "INFO", INFORMATION: "INFO",
  DEBUG: "DEBUG", DBG: "DEBUG", FINE: "DEBUG",
  TRACE: "TRACE", FINEST: "TRACE", VERBOSE: "TRACE",
};
const KLOG = { I: "INFO", W: "WARN", E: "ERROR", F: "FATAL" };

// Timestamps that commonly start a line. Captured so we can show "first seen / last seen".
const LEADING_TS = new RegExp(
  "^\\s*[\\[(]?(" +
    "\\d{4}-\\d{2}-\\d{2}[T ]\\d{2}:\\d{2}:\\d{2}(?:[.,]\\d+)?(?:Z|[+-]\\d{2}:?\\d{2})?" + // ISO 8601
    "|\\d{4}/\\d{2}/\\d{2} \\d{2}:\\d{2}:\\d{2}(?:[.,]\\d+)?" + // 2026/12/15 06:00:01
    "|[A-Z][a-z]{2} +\\d{1,2} \\d{2}:\\d{2}:\\d{2}" + // syslog: Dec 15 06:00:01
    "|\\d{2}/[A-Z][a-z]{2}/\\d{4}:\\d{2}:\\d{2}:\\d{2} [+-]\\d{4}" + // nginx: 15/Dec/2026:06:00:01 +0000
    "|\\d{2}:\\d{2}:\\d{2}(?:[.,]\\d+)?" + // bare time
    "|\\d{13}|\\d{10}(?:\\.\\d+)?" + // epoch ms / s
  ")[\\])]?[\\s,|:-]*"
);
const KLOG_PREFIX = /^([IWEF])(\d{4} \d{2}:\d{2}:\d{2}\.\d+)\s+/;
const LEVEL_PREFIX = /^[\s|:-]*[\[(<]?\s*([A-Za-z]{3,11})\s*[\])>]?\s*[:|-]?\s+/;
const LEVEL_KV = /\b(?:level|lvl|severity|loglevel)\s*[=:]\s*"?([A-Za-z]+)"?/i;
const LEVEL_UPPER = /(?:^|[\s\[(<|])(FATAL|CRITICAL|CRIT|PANIC|ERROR|ERR|SEVERE|WARNING|WARN|INFO|NOTICE|DEBUG|TRACE)(?=$|[\s\])>|:])/;
const LEVEL_BRACKETED = /[\[(<]\s*(fatal|critical|crit|panic|error|err|severe|warning|warn|info|notice|debug|trace)\s*[\])>]/i;
const LOOKS_LIKE_ERROR = /(?:^|\s)(?:[\w.$]*(?:Exception|Error)\b(?::|$)|panic:|Traceback \(most recent call last\))/;

// Lines that belong to the entry above them (stack traces, wrapped messages).
const CONTINUATION = /^(?:\s+\S|\s*at [\w$.<>]+[(\s]|\s*\.\.\. \d+ more|Caused by:|Traceback \(most recent call last\):|goroutine \d+ \[)/;

const MASKS = [
  [/\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d{2}:?\d{2})?/g, "<ts>"],
  [/\b\d{2}:\d{2}:\d{2}(?:[.,]\d+)?\b/g, "<time>"],
  [/\bhttps?:\/\/[^\s"'<>]+/g, "<url>"],
  [/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g, "<email>"],
  [/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "<uuid>"],
  [/\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{1,5})?\b/g, "<ip>"],
  [/\b(?:[0-9a-f]{1,4}:){4,7}[0-9a-f]{1,4}\b/gi, "<ip>"],
  [/\b0x[0-9a-f]+\b/gi, "<hex>"],
  [/\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{8,}\b/gi, "<hex>"],
  [/"(?:[^"\\]|\\.){0,200}"/g, '"<str>"'],
  // Tokens that mix letters and digits and look like an id: req-8f3a2c, user_48213, web-7d9f8-xk2lp
  [/(?<![\w<])(?=[\w-]*\d)(?=[\w-]*[A-Za-z])[A-Za-z][\w]*[-_][\w-]+(?![\w>])/g, "<id>"],
  [/(?<![\w<])(?=[A-Za-z]*\d)[A-Za-z0-9]{12,}(?![\w>])/g, "<id>"],
  [/(?<![A-Za-z_<])[-+]?\d+(?:\.\d+)?/g, "<n>"],
];

export function mask(msg) {
  let s = msg;
  for (const [re, to] of MASKS) s = s.replace(re, to);
  s = s.replace(/<n>(?:[.,:]<n>)+/g, "<n>"); // 1.2.3 / 1,234
  s = s.replace(/(<(\w+)>)(?:\s*,\s*<\2>)+/g, "$1…"); // "<n>, <n>, <n>" → "<n>…" so list lengths don't split groups
  return s.replace(/\s+/g, " ").trim();
}

function normLevel(word) {
  return word ? ALIASES[word.toUpperCase()] || null : null;
}

function fromJson(line) {
  const t = line.trim();
  if (t[0] !== "{" || t[t.length - 1] !== "}") return null;
  let o;
  try { o = JSON.parse(t); } catch { return null; }
  if (!o || typeof o !== "object") return null;
  const pick = (...keys) => { for (const k of keys) if (o[k] != null && o[k] !== "") return o[k]; return null; };
  const msg = pick("msg", "message", "event", "text", "log");
  if (msg == null) return null;
  let level = pick("level", "severity", "lvl", "levelname", "log.level");
  if (typeof level === "number") level = level >= 50 ? "ERROR" : level >= 40 ? "WARN" : level >= 30 ? "INFO" : "DEBUG"; // pino/bunyan
  const ts = pick("time", "timestamp", "ts", "@timestamp", "t");
  const err = pick("err", "error", "exception");
  let text = String(msg);
  if (err && typeof err === "object" && err.message) text += ` (${err.message})`;
  else if (typeof err === "string") text += ` (${err})`;
  return { ts: ts == null ? "" : String(ts), level: normLevel(String(level || "")) || "OTHER", message: text };
}

/** Split one physical line into timestamp, level and message. */
export function parseLine(line) {
  const json = fromJson(line);
  if (json) return json;

  let rest = line;
  let ts = "";
  let level = null;

  const k = rest.match(KLOG_PREFIX);
  if (k) { level = KLOG[k[1]]; ts = k[2]; rest = rest.slice(k[0].length); }
  else {
    const m = rest.match(LEADING_TS);
    if (m) { ts = m[1]; rest = rest.slice(m[0].length); }
  }

  if (!level) {
    const p = rest.match(LEVEL_PREFIX);
    const lp = p && normLevel(p[1]);
    if (lp && (p[1] === p[1].toUpperCase() || /^[\s|:-]*[\[(<]/.test(p[0]) || /[:|]/.test(p[0]))) {
      level = lp; rest = rest.slice(p[0].length);
    }
  }
  if (!level) {
    const kv = rest.match(LEVEL_KV);
    level = normLevel(kv && kv[1]);
    if (level) rest = rest.replace(kv[0], "").trim();
  }
  if (!level) {
    const head = rest.slice(0, 120);
    const u = head.match(LEVEL_UPPER) || head.match(LEVEL_BRACKETED);
    level = normLevel(u && u[1]);
  }
  if (!level && LOOKS_LIKE_ERROR.test(rest)) level = "ERROR";

  return { ts, level: level || "OTHER", message: rest.trim() };
}

/** Join continuation lines onto the entry above. Returns entries with their source line numbers. */
export function toEntries(text) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const entries = [];
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (!raw.trim()) continue;
    const prev = entries[entries.length - 1];
    if (prev && CONTINUATION.test(raw) && !LEADING_TS.test(raw.trimStart()) ) {
      prev.extra.push(raw);
      continue;
    }
    entries.push({ line: i + 1, raw, extra: [], ...parseLine(raw) });
  }
  return { entries, lineCount: lines.filter((l) => l.trim()).length };
}

/**
 * Group a log into patterns.
 * @param {string} text the log
 * @param {{baseline?: string, bins?: number}} opts baseline: an older log; patterns missing from it are marked new
 */
export function groupLog(text, opts = {}) {
  const bins = opts.bins || 40;
  const { entries, lineCount } = toEntries(text);
  const groups = new Map();
  const levelCounts = Object.fromEntries(LEVELS.map((l) => [l, 0]));

  entries.forEach((e, idx) => {
    const pattern = mask(e.message) || "(empty)";
    const key = e.level + "\u0000" + pattern;
    let g = groups.get(key);
    if (!g) {
      g = { key, level: e.level, pattern, count: 0, firstLine: e.line, lastLine: e.line, firstTs: e.ts, lastTs: e.ts,
        firstIndex: idx, examples: [], spark: new Array(bins).fill(0), isNew: false };
      groups.set(key, g);
    }
    g.count++;
    g.lastLine = e.line;
    if (e.ts) { g.lastTs = e.ts; if (!g.firstTs) g.firstTs = e.ts; }
    if (g.examples.length < 3) g.examples.push({ line: e.line, text: [e.raw, ...e.extra].join("\n") });
    g.spark[Math.min(bins - 1, Math.floor((idx / Math.max(1, entries.length)) * bins))]++;
    levelCounts[e.level]++;
  });

  let hasBaseline = false;
  if (opts.baseline && opts.baseline.trim()) {
    hasBaseline = true;
    const known = new Set(toEntries(opts.baseline).entries.map((e) => e.level + "\u0000" + (mask(e.message) || "(empty)")));
    for (const g of groups.values()) g.isNew = !known.has(g.key);
  }

  const list = [...groups.values()];
  for (const g of list) g.score = standOut(g, hasBaseline);
  return { groups: list, levelCounts, entryCount: entries.length, lineCount, hasBaseline };
}

/** Higher = more worth a look: severe, rare, new, or only showing up late in the log. */
export function standOut(g, hasBaseline) {
  let s = WEIGHT[g.level] / Math.sqrt(g.count);
  if (hasBaseline && g.isNew) s *= 8;
  if (g.count <= 2 && (g.level === "ERROR" || g.level === "FATAL")) s *= 2;
  return s;
}

export function sortGroups(list, by) {
  const out = [...list];
  if (by === "count") out.sort((a, b) => b.count - a.count || a.firstLine - b.firstLine);
  else if (by === "first") out.sort((a, b) => a.firstLine - b.firstLine);
  else if (by === "last") out.sort((a, b) => b.firstLine - a.firstLine);
  else out.sort((a, b) => b.score - a.score || a.count - b.count || a.firstLine - b.firstLine);
  return out;
}

export function toMarkdown(list) {
  const esc = (s) => s.replace(/\|/g, "\\|");
  const rows = list.map((g) => `| ${g.count} | ${g.level}${g.isNew ? " (new)" : ""} | \`${esc(g.pattern)}\` | ${g.firstLine} |`);
  return ["| Count | Level | Pattern | First line |", "|---:|---|---|---:|", ...rows].join("\n");
}
