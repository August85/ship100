// Timestamp & ID Decoder: Day 39 of Ship 100. The page; the decoding itself is in decode.js.
import { decode, formatIn, isoUtc, jwtState, nsToMs, offsetLabel, relative, SAMPLES } from "./decode.js";

const $ = (id) => document.getElementById(id);
const input = $("input"), zoneSelect = $("zone"), result = $("result"), status = $("status"), clear = $("clear");
const ZONE_KEY = "ship100-day39-zone"; // the only thing ever stored; what you paste never is

/** el("p", { class: "x" }, "text", child). Text goes in as text, never as HTML. */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== false) node.setAttribute(k, v === true ? "" : v);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

/* ---------- time zone ---------- */

const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const zones = [...new Set(["UTC", localZone, ...(Intl.supportedValuesOf?.("timeZone") ?? [])])];
for (const z of zones) {
  const tag = z === localZone ? " (this device)" : "";
  zoneSelect.append(el("option", { value: z }, z.replaceAll("_", " ") + tag));
}
let saved = null;
try { saved = localStorage.getItem(ZONE_KEY); } catch { /* storage is off; use the device zone */ }
zoneSelect.value = zones.includes(saved) ? saved : localZone;

/* ---------- pieces ---------- */

let live = []; // functions that refresh relative times once a second

function relativeText(ms) {
  const span = el("span");
  const tick = () => { span.textContent = relative(ms, Date.now()); };
  tick();
  live.push(tick);
  return span;
}

function copyButton(text, what) {
  const b = el("button", { type: "button", class: "copy", "aria-label": `Copy ${what}` }, "Copy");
  b.addEventListener("click", async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch { ok = false; }
    b.textContent = ok ? "Copied" : "Failed";
    status.textContent = ok ? `Copied ${what}` : `Couldn't copy ${what}`;
    setTimeout(() => { b.textContent = "Copy"; }, 1400);
  });
  return b;
}

function timeCard(ns, zone) {
  const ms = nsToMs(ns);
  const seconds = String(Math.floor(ms / 1000));
  const rows = [["ISO 8601, UTC", isoUtc(ns)], ["Unix seconds", seconds], ["Unix milliseconds", String(ms)]];
  if (zone !== "UTC") rows.unshift(["UTC", formatIn(ns, "UTC")]);
  return el("section", { class: "card time", "aria-label": "Time" },
    el("p", { class: "when" }, formatIn(ns, zone)),
    el("p", { class: "muted where" }, `${zone.replaceAll("_", " ")} (${offsetLabel(ns, zone)}) · `, relativeText(ms)),
    el("dl", { class: "rows" }, ...rows.map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, el("code", {}, v), copyButton(v, k))))));
}

function anatomy(c) {
  const names = c.segmentNames ?? c.fields.map((f) => f.label);
  const strip = el("p", { class: "strip" }, ...c.segments.map((s) =>
    s.field === undefined ? el("span", {}, s.text) : el("span", { class: `seg c${s.field}`, title: names[s.field] }, s.text)));
  const used = new Set(c.segments.map((s) => s.field));
  const list = c.segmentNames
    ? el("ul", { class: "legend" }, ...names.map((n, i) => el("li", {}, el("i", { class: `dot c${i}` }), n)))
    : el("dl", { class: "rows fields" }, ...c.fields.map((f, i) => el("div", {},
      el("dt", {}, el("i", { class: used.has(i) ? `dot c${i}` : "dot" }), f.label),
      el("dd", {}, el("code", {}, f.value), el("span", { class: "muted hint" }, f.hint)))));
  return el("section", { class: "card" }, el("h2", {}, c.segmentsLabel), strip, list);
}

function claimTable(title, rows, zone) {
  return el("section", { class: "card" }, el("h2", {}, title),
    rows.length ? el("dl", { class: "rows claims" }, ...rows.map((r) => el("div", {},
      el("dt", {}, el("code", {}, r.label), r.hint && el("span", { class: "muted hint" }, r.hint)),
      el("dd", {}, el("code", {}, r.value),
        r.ms !== undefined && el("span", { class: "hint" }, `${formatIn(BigInt(Math.floor(r.ms)) * 1_000_000n, zone)} · `, relativeText(r.ms))))))
      : el("p", { class: "muted" }, "Empty."));
}

function jwtCards(c, zone) {
  const out = [];
  if (c.jwt.payload) {
    const badge = el("p", { class: "state" });
    const tick = () => {
      const s = jwtState(c.jwt.times, Date.now());
      badge.className = `state ${s.tone}`;
      badge.textContent = s.text;
    };
    tick();
    live.push(tick);
    out.push(el("section", { class: "card" }, badge,
      el("p", { class: "muted flush" }, "This only reads the token. The signature is not checked, so don't treat the contents as proof of anything.")));
    out.push(claimTable("Payload", c.jwt.payload, zone));
  }
  out.push(claimTable("Header", c.jwt.header, zone));
  return out;
}

/* ---------- render ---------- */

function render(pick = 0, focusPick = false) {
  const zone = zoneSelect.value;
  live = [];
  clear.hidden = !input.value;
  const r = decode(input.value, { zone });
  if (!r) { result.replaceChildren(); status.textContent = ""; return; }
  if (r.error) {
    result.replaceChildren(el("p", { class: "card error" }, r.error));
    status.textContent = r.error;
    return;
  }
  const c = r.candidates[pick];
  const nodes = [el("h2", { class: "kind" }, c.title)];
  if (r.candidates.length > 1) {
    nodes.push(el("p", { class: "muted flush" }, "This number fits more than one format. Pick the one you meant:"),
      el("div", { class: "picks", role: "group", "aria-label": "Read it as" }, ...r.candidates.map((o, i) =>
        el("button", { type: "button", "aria-pressed": String(i === pick), onclick: () => render(i, true) },
          el("strong", {}, o.title), el("span", {}, formatIn(o.ns, zone))))));
  }
  if (c.notes.length) nodes.push(el("ul", { class: "notes" }, ...c.notes.map((n) => el("li", {}, n))));
  if (c.ns !== undefined) nodes.push(timeCard(c.ns, zone));
  if (c.jwt) nodes.push(...jwtCards(c, zone));
  if (c.segments) nodes.push(anatomy(c));
  result.replaceChildren(...nodes);
  if (focusPick) result.querySelector('[aria-pressed="true"]')?.focus();
  status.textContent = c.ns === undefined ? c.title : `${c.title}: ${formatIn(c.ns, zone)}`;
}

for (const [name, make] of Object.entries(SAMPLES)) {
  $("samples").append(el("button", { type: "button", onclick: () => { input.value = make(Date.now()); render(); } }, name));
}
input.addEventListener("input", () => render());
clear.addEventListener("click", () => { input.value = ""; render(); input.focus(); });
zoneSelect.addEventListener("change", () => {
  try { localStorage.setItem(ZONE_KEY, zoneSelect.value); } catch { /* not saved, still works */ }
  const pressed = [...result.querySelectorAll(".picks button")].findIndex((b) => b.getAttribute("aria-pressed") === "true");
  render(Math.max(0, pressed));
});
setInterval(() => live.forEach((tick) => tick()), 1000);
render(); // the browser may have restored text after a reload
