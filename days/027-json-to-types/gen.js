// JSON → types. Infers one shape from a JSON value, then prints it in four languages.
// Pure functions, no DOM, so it runs in the browser and in `node test.mjs`.

const T = (kind, extra = {}) => ({ kind, nullable: false, ...extra });

// ---------- inference ----------

export function infer(v) {
  if (v === null) return T("null");
  if (Array.isArray(v)) {
    let item = T("never"); // "no information yet": an empty array
    for (const x of v) item = merge(item, infer(x));
    return T("array", { of: item });
  }
  switch (typeof v) {
    case "string": return T("string");
    case "boolean": return T("bool");
    case "number": return Number.isInteger(v) ? T("int", { big: Math.abs(v) > 2147483647 }) : T("float");
    case "object": {
      const fields = new Map();
      for (const [k, x] of Object.entries(v)) fields.set(k, { type: infer(x), optional: false });
      return T("object", { fields });
    }
  }
  return T("any");
}

export function merge(a, b) {
  if (a.kind === "never") return { ...b, nullable: a.nullable || b.nullable };
  if (b.kind === "never") return { ...a, nullable: a.nullable || b.nullable };
  if (a.kind === "null") return { ...b, nullable: true };
  if (b.kind === "null") return { ...a, nullable: true };
  const nullable = a.nullable || b.nullable;
  let r;
  if (a.kind === b.kind) {
    if (a.kind === "int") r = T("int", { big: a.big || b.big });
    else if (a.kind === "array") r = T("array", { of: merge(a.of, b.of) });
    else if (a.kind === "object") {
      const fields = new Map();
      for (const [k, fa] of a.fields) {
        const fb = b.fields.get(k);
        fields.set(k, fb
          ? { type: merge(fa.type, fb.type), optional: fa.optional || fb.optional }
          : { type: fa.type, optional: true });
      }
      for (const [k, fb] of b.fields) if (!a.fields.has(k)) fields.set(k, { type: fb.type, optional: true });
      r = T("object", { fields });
    } else r = T(a.kind);
  } else if ((a.kind === "int" || a.kind === "float") && (b.kind === "int" || b.kind === "float")) {
    r = T("float");
  } else r = T("any");
  r.nullable = nullable;
  return r;
}

// ---------- names ----------

const words = (s) => String(s)
  .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
  .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
  .split(/[^A-Za-z0-9]+/).filter(Boolean);
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

export function pascal(s) {
  const n = words(s).map(cap).join("");
  if (!n) return "Item";
  return /^\d/.test(n) ? "T" + n : n;
}
export function camel(s) {
  const w = words(s);
  if (!w.length) return "field";
  const n = w[0].toLowerCase() + w.slice(1).map(cap).join("");
  return /^\d/.test(n) ? "_" + n : n;
}
export function snake(s) {
  const n = words(s).map((w) => w.toLowerCase()).join("_");
  if (!n) return "field";
  return /^\d/.test(n) ? "_" + n : n;
}
export function singular(name) {
  if (/ies$/.test(name) && name.length > 3) return name.slice(0, -3) + "y";
  if (/(ss|us|is)$/.test(name)) return name + "Item";
  if (/(ches|shes|xes|sses)$/.test(name)) return name.slice(0, -2);
  if (/s$/.test(name) && name.length > 1) return name.slice(0, -1);
  return name + "Item";
}

// Names that would clash with a built-in type in one of the four languages.
const TAKEN = new Set(("Any Array Bool Boolean Character Codable Data Date Decimal Decoder Dictionary Double Encoder " +
  "Error Float Int Integer List Long Map Never Nothing Number Object Optional Protocol Record Result Self Set " +
  "Short String Type Unit URL UUID Void JSONValue JsonElement Dict Tuple").split(" "));

function sig(t) {
  switch (t.kind) {
    case "object": return "{" + [...t.fields].map(([k, f]) => `${JSON.stringify(k)}${f.optional ? "?" : ""}:${sig(f.type)}${f.type.nullable ? "|null" : ""}`).join(",") + "}";
    case "array": return "[" + sig(t.of) + (t.of.nullable ? "|null" : "") + "]";
    case "int": return t.big ? "long" : "int";
    default: return t.kind;
  }
}

// Gives every object a unique type name. Two objects with exactly the same shape share one type.
export function analyze(json, rootName = "Root") {
  const root = infer(json);
  const list = [];
  const used = new Set();
  const bySig = new Map();
  const unique = (base) => {
    let n = TAKEN.has(base) ? base + "Model" : base;
    if (!used.has(n)) { used.add(n); return n; }
    let i = 2;
    while (used.has(n + i)) i++;
    used.add(n + i);
    return n + i;
  };
  const walk = (t, hint) => {
    if (t.kind === "array") return walk(t.of, singular(pascal(hint)));
    if (t.kind !== "object") return;
    if (t.fields.size === 0) { t.kind = "map"; return; }
    const s = sig(t);
    if (bySig.has(s)) { t.name = bySig.get(s); return; }
    t.name = unique(pascal(hint));
    bySig.set(s, t.name);
    list.push(t);
    for (const [k, f] of t.fields) walk(f.type, k);
  };
  const rn = pascal(rootName) || "Root";
  if (root.kind === "array") {
    let inner = root;
    while (inner.kind === "array") inner = inner.of;
    walk(inner, rn);
  } else walk(root, rn);
  return { root, types: list, rootName: rn };
}

function fieldNames(obj, conv, reserved, escape) {
  const seen = new Set();
  const out = new Map();
  for (const k of obj.fields.keys()) {
    let n = conv(k);
    if (seen.has(n)) { let i = 2; while (seen.has(n + i)) i++; n = n + i; }
    seen.add(n);
    out.set(k, reserved.has(n) ? escape(n) : n);
  }
  return out;
}

const uses = (types, pred) => {
  const hit = (t) => pred(t) || (t.kind === "array" && hit(t.of));
  return types.some((o) => [...o.fields.values()].some((f) => hit(f.type)));
};
const isLoose = (t) => t.kind === "any" || t.kind === "never" || t.kind === "null" || t.kind === "map";

// ---------- TypeScript ----------

function tsType(t) {
  let s;
  switch (t.kind) {
    case "string": s = "string"; break;
    case "int": case "float": s = "number"; break;
    case "bool": s = "boolean"; break;
    case "array": { const e = tsType(t.of); s = (e.includes(" ") ? `(${e})` : e) + "[]"; break; }
    case "object": s = t.name; break;
    case "map": s = "Record<string, unknown>"; break;
    default: s = "unknown";
  }
  return t.nullable && s !== "unknown" ? `${s} | null` : s;
}

export function toTypeScript({ root, types, rootName }) {
  const out = [];
  if (root.kind !== "object") out.push(`export type ${rootName}${root.kind === "array" && types.length ? "List" : ""} = ${tsType(root)};`, "");
  for (const o of types) {
    out.push(`export interface ${o.name} {`);
    for (const [k, f] of o.fields) {
      const key = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
      out.push(`  ${key}${f.optional ? "?" : ""}: ${tsType(f.type)};`);
    }
    out.push("}", "");
  }
  return out.join("\n").trimEnd() + "\n";
}

// ---------- Swift ----------

const SWIFT_KW = new Set(("associatedtype class deinit enum extension fileprivate func import init inout internal let open " +
  "operator private protocol public rethrows static struct subscript typealias var break case continue default defer do " +
  "else fallthrough for guard if in repeat return switch where while as Any catch false is nil super self Self throw " +
  "throws true try Type").split(" "));

const SWIFT_JSONVALUE = `/// Any JSON value, for fields whose type couldn't be worked out from the sample.
enum JSONValue: Codable, Hashable {
    case string(String), number(Double), bool(Bool), object([String: JSONValue]), array([JSONValue]), null

    init(from decoder: Decoder) throws {
        let c = try decoder.singleValueContainer()
        if c.decodeNil() { self = .null }
        else if let v = try? c.decode(Bool.self) { self = .bool(v) }
        else if let v = try? c.decode(Double.self) { self = .number(v) }
        else if let v = try? c.decode(String.self) { self = .string(v) }
        else if let v = try? c.decode([JSONValue].self) { self = .array(v) }
        else { self = .object(try c.decode([String: JSONValue].self)) }
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.singleValueContainer()
        switch self {
        case .string(let v): try c.encode(v)
        case .number(let v): try c.encode(v)
        case .bool(let v): try c.encode(v)
        case .object(let v): try c.encode(v)
        case .array(let v): try c.encode(v)
        case .null: try c.encodeNil()
        }
    }
}`;

function swiftType(t) {
  let s;
  switch (t.kind) {
    case "string": s = "String"; break;
    case "int": s = "Int"; break;
    case "float": s = "Double"; break;
    case "bool": s = "Bool"; break;
    case "array": s = `[${swiftType(t.of)}]`; break;
    case "object": s = t.name; break;
    case "map": s = "[String: JSONValue]"; break;
    default: s = "JSONValue";
  }
  return t.nullable || t.kind === "null" ? s + "?" : s;
}

export function toSwift({ root, types, rootName }) {
  const out = ["import Foundation", ""];
  if (root.kind !== "object") out.push(`// let value = try JSONDecoder().decode(${swiftType(root).replace(/\?$/, "")}.self, from: data)`, "");
  else out.push(`// let value = try JSONDecoder().decode(${rootName}.self, from: data)`, "");
  for (const o of types) {
    const names = fieldNames(o, camel, SWIFT_KW, (n) => "`" + n + "`");
    out.push(`struct ${o.name}: Codable {`);
    for (const [k, f] of o.fields) {
      let ty = swiftType(f.type);
      if (f.optional && !ty.endsWith("?")) ty += "?";
      out.push(`    let ${names.get(k)}: ${ty}`);
    }
    if ([...names].some(([k, n]) => n.replace(/`/g, "") !== k)) {
      out.push("", "    enum CodingKeys: String, CodingKey {");
      for (const [k, n] of names) out.push(n.replace(/`/g, "") === k ? `        case ${n}` : `        case ${n} = ${JSON.stringify(k)}`);
      out.push("    }");
    }
    out.push("}", "");
  }
  if (uses(types, isLoose) || isLoose(root) || (root.kind === "array" && isLoose(root.of))) out.push(SWIFT_JSONVALUE, "");
  return out.join("\n").trimEnd() + "\n";
}

// ---------- Kotlin (kotlinx.serialization) ----------

const KOTLIN_KW = new Set(("as break class continue do else false for fun if in interface is null object package return " +
  "super this throw true try typealias typeof val var when while").split(" "));

function kotlinType(t) {
  let s;
  switch (t.kind) {
    case "string": s = "String"; break;
    case "int": s = t.big ? "Long" : "Int"; break;
    case "float": s = "Double"; break;
    case "bool": s = "Boolean"; break;
    case "array": s = `List<${kotlinType(t.of)}>`; break;
    case "object": s = t.name; break;
    case "map": s = "Map<String, JsonElement>"; break;
    default: s = "JsonElement";
  }
  return t.nullable || t.kind === "null" ? s + "?" : s;
}

export function toKotlin({ root, types, rootName }) {
  const body = [];
  let serialName = false;
  for (const o of types) {
    const names = fieldNames(o, camel, KOTLIN_KW, (n) => "`" + n + "`");
    body.push("@Serializable", `data class ${o.name}(`);
    for (const [k, f] of o.fields) {
      let ty = kotlinType(f.type);
      const opt = f.optional || ty.endsWith("?");
      if (opt && !ty.endsWith("?")) ty += "?";
      const n = names.get(k);
      const ann = n.replace(/`/g, "") === k ? "" : `@SerialName(${JSON.stringify(k)}) `;
      if (ann) serialName = true;
      body.push(`    ${ann}val ${n}: ${ty}${opt ? " = null" : ""},`);
    }
    body.push(")", "");
  }
  const head = [];
  if (serialName) head.push("import kotlinx.serialization.SerialName");
  head.push("import kotlinx.serialization.Serializable");
  const text = body.join("\n");
  if (text.includes("JsonElement") || kotlinType(root).includes("JsonElement")) head.push("import kotlinx.serialization.json.JsonElement");
  head.push("", `// val value = Json { ignoreUnknownKeys = true }.decodeFromString<${kotlinType(root).replace(/\?$/, "")}>(text)`, "");
  return (head.join("\n") + "\n" + text).trimEnd() + "\n";
}

// ---------- Python (dataclasses) ----------

const PY_KW = new Set(("False None True and as assert async await break class continue def del elif else except finally " +
  "for from global if import in is lambda nonlocal not or pass raise return try while with yield").split(" "));

function pyType(t) {
  let s;
  switch (t.kind) {
    case "string": s = "str"; break;
    case "int": s = "int"; break;
    case "float": s = "float"; break;
    case "bool": s = "bool"; break;
    case "array": s = `list[${pyType(t.of)}]`; break;
    case "object": s = t.name; break;
    case "map": s = "dict[str, Any]"; break;
    default: return "Any";
  }
  return t.nullable ? `Optional[${s}]` : s;
}

// Python expression that turns raw JSON `expr` into type `t`, or null if no conversion is needed.
function pyConv(t, expr, depth = 0) {
  let c = null;
  if (t.kind === "object") c = `${t.name}.from_dict(${expr})`;
  else if (t.kind === "float") c = `float(${expr})`;
  else if (t.kind === "array") {
    const v = depth ? `x${depth}` : "x";
    const inner = pyConv(t.of, v, depth + 1);
    if (inner) c = `[${inner} for ${v} in ${expr}]`;
  }
  if (c && t.nullable) c = `${c} if ${expr} is not None else None`;
  return c;
}

export function toPython({ root, types, rootName }) {
  const out = ["from __future__ import annotations", "", "from dataclasses import dataclass", "from typing import Any, Optional", ""];
  const rootConv = pyConv(root, "json.loads(text)");
  out.push(`# value = ${rootConv || "json.loads(text)"}`, "");
  for (const o of types) {
    const names = fieldNames(o, snake, PY_KW, (n) => n + "_");
    const pyOpt = (f) => f.optional || f.type.nullable || pyType(f.type) === "Any";
    const fields = [...o.fields].sort((a, b) => pyOpt(a[1]) - pyOpt(b[1]));
    out.push("", "@dataclass", `class ${o.name}:`);
    for (const [k, f] of fields) {
      let ty = pyType(f.type);
      const opt = pyOpt(f);
      if (f.optional && !ty.startsWith("Optional") && ty !== "Any") ty = `Optional[${ty}]`;
      out.push(`    ${names.get(k)}: ${ty}${opt ? " = None" : ""}`);
    }
    out.push("", "    @staticmethod", `    def from_dict(d: dict[str, Any]) -> ${o.name}:`, `        return ${o.name}(`);
    for (const [k, f] of fields) {
      const key = JSON.stringify(k);
      const get = f.optional ? `d.get(${key})` : `d[${key}]`;
      let conv = pyConv({ ...f.type, nullable: f.type.nullable || f.optional }, get);
      out.push(`            ${names.get(k)}=${conv || get},`);
    }
    out.push("        )", "");
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n\n").trimEnd() + "\n";
}

export const LANGS = {
  typescript: { label: "TypeScript", ext: "ts", run: toTypeScript },
  swift: { label: "Swift", ext: "swift", run: toSwift },
  kotlin: { label: "Kotlin", ext: "kt", run: toKotlin },
  python: { label: "Python", ext: "py", run: toPython },
};
