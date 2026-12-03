// JSON to Types: Day 27 of Ship 100.
// Plain ES module, no build step. Everything runs locally; nothing is sent anywhere.
import { analyze, LANGS } from "./gen.js";

const $ = (s) => document.querySelector(s);
const src = $("#src"), rootInput = $("#rootName"), status = $("#status");
const out = $("#out code"), tabs = $("#tabs");

const store = {
  get(k) { try { return localStorage.getItem("ship100.json2types." + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem("ship100.json2types." + k, v); } catch { /* private mode */ } },
};

const SAMPLE = {
  id: 4211,
  login: "ada-l",
  display_name: "Ada Lovelace",
  isAdmin: false,
  score: 98.5,
  created_at: "2026-11-30T09:12:00Z",
  avatar_url: null,
  tags: ["math", "engines"],
  address: { city: "London", "post-code": "W1", geo: { lat: 51.5, lng: -0.12 } },
  repos: [
    { name: "analytical-engine", stars: 120, private: false, topics: ["notes"], license: { key: "mit" } },
    { name: "bernoulli", stars: 7, private: true, topics: [], license: null, archived_at: "2026-01-02" },
  ],
};

let lang = store.get("lang") in LANGS ? store.get("lang") : "typescript";
let text = "";

// ---- tabs (roving tabindex, arrow keys move between them) ----
const keys = Object.keys(LANGS);
for (const k of keys) {
  const b = document.createElement("button");
  b.type = "button";
  b.setAttribute("role", "tab");
  b.id = "tab-" + k;
  b.textContent = LANGS[k].label;
  b.addEventListener("click", () => select(k));
  tabs.append(b);
}
tabs.addEventListener("keydown", (e) => {
  const i = keys.indexOf(lang);
  let n = null;
  if (e.key === "ArrowRight") n = (i + 1) % keys.length;
  if (e.key === "ArrowLeft") n = (i - 1 + keys.length) % keys.length;
  if (e.key === "Home") n = 0;
  if (e.key === "End") n = keys.length - 1;
  if (n === null) return;
  e.preventDefault();
  select(keys[n]);
  $("#tab-" + keys[n]).focus();
});
function select(k) {
  lang = k;
  store.set("lang", k);
  for (const b of tabs.children) {
    const on = b.id === "tab-" + k;
    b.setAttribute("aria-selected", on);
    b.tabIndex = on ? 0 : -1;
  }
  $("#out").setAttribute("aria-labelledby", "tab-" + k);
  render();
}

// ---- tiny highlighter: comments, strings, keywords, type names ----
const KW = /^(export|interface|type|import|struct|enum|case|let|var|func|init|try|if|else|switch|self|data|class|val|from|def|return|for|in|is|not|None|null|true|false|static|throws)$/;
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
function highlight(code) {
  return code.replace(/(\/\/[^\n]*|#[^\n]*)|("(?:\\.|[^"\\\n])*")|(@?[A-Za-z_]\w*)|([^"#/@A-Za-z_]+|.)/g, (m, c, s, w) => {
    if (c) return `<span class="c">${esc(c)}</span>`;
    if (s) return `<span class="s">${esc(s)}</span>`;
    if (w) {
      if (KW.test(w) || w.startsWith("@")) return `<span class="k">${esc(w)}</span>`;
      if (/^[A-Z]/.test(w)) return `<span class="t">${esc(w)}</span>`;
    }
    return esc(m);
  });
}

// "Unexpected token } in JSON at position 42" / "(line 3 column 5)" → "Line 3, column 5: Unexpected token }".
function parseError(err, input) {
  const msg = String(err.message || err);
  let line, col;
  const lc = msg.match(/line (\d+) column (\d+)/);
  const pos = msg.match(/position (\d+)/);
  if (lc) [line, col] = [+lc[1], +lc[2]];
  else if (pos) {
    const before = input.slice(0, +pos[1]).split("\n");
    line = before.length;
    col = before.at(-1).length + 1;
  }
  const short = msg.replace(/^JSON\.parse: /, "").replace(/,? ?"[^"]*"\.\.\. is not valid JSON/, "")
    .replace(/ in JSON at position \d+.*$/, "").replace(/\s*\(line \d+ column \d+\)/, "").replace(/ at line \d+ column \d+ of the JSON data/, "");
  return line ? `Line ${line}, column ${col}: ${short}` : short;
}

function render() {
  const input = src.value;
  if (!input.trim()) {
    text = "";
    out.textContent = "";
    status.className = "status";
    status.textContent = "Paste JSON on the left, or try the sample.";
    return;
  }
  let json;
  try {
    json = JSON.parse(input);
  } catch (err) {
    status.className = "status err";
    status.textContent = parseError(err, input);
    return; // keep the last good output on screen while typing
  }
  const model = analyze(json, rootInput.value.trim() || "Root");
  text = LANGS[lang].run(model);
  out.innerHTML = highlight(text);
  const n = model.types.length;
  const f = model.types.reduce((s, t) => s + t.fields.size, 0);
  status.className = "status ok";
  status.textContent = n ? `${n} type${n === 1 ? "" : "s"}, ${f} field${f === 1 ? "" : "s"}` : "No objects found, so there's just one type alias.";
}

let timer;
const schedule = () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    render();
    if (src.value.length < 500_000) store.set("src", src.value);
    store.set("root", rootInput.value);
  }, 150);
};
src.addEventListener("input", schedule);
rootInput.addEventListener("input", schedule);

$("#sample").addEventListener("click", () => {
  src.value = JSON.stringify(SAMPLE, null, 2);
  rootInput.value = "User";
  schedule();
});
$("#format").addEventListener("click", () => {
  try { src.value = JSON.stringify(JSON.parse(src.value), null, 2); schedule(); } catch { render(); }
});
$("#clear").addEventListener("click", () => { src.value = ""; schedule(); src.focus(); });

const flash = (btn, label) => {
  const was = btn.textContent;
  btn.textContent = label;
  setTimeout(() => (btn.textContent = was), 1200);
};
$("#copy").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    flash(btn, "Copied");
  } catch {
    const r = document.createRange();
    r.selectNodeContents(out);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
    flash(btn, "Selected");
  }
});
$("#download").addEventListener("click", () => {
  if (!text) return;
  const name = (rootInput.value.trim() || "Root").replace(/[^\w-]/g, "") || "Root";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  a.download = `${name}.${LANGS[lang].ext}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

const saved = store.get("src");
src.value = saved ?? JSON.stringify(SAMPLE, null, 2);
rootInput.value = store.get("root") || (saved ? "Root" : "User");
select(lang);
