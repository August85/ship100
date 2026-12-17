// Mock Interview Clock: Day 35 of Ship 100.
// Plain ES module, no build step, no network. Settings and past rounds live in localStorage only.

const $ = (s) => document.querySelector(s);

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const KEY = { settings: "mic.settings.v1", history: "mic.history.v1" };

// ---- Phases ---------------------------------------------------------------
// Share of total time. 45 min -> 5 / 10 / 22 / 8.
const PHASES = [
  {
    id: "clarify", name: "Clarify", share: 0.11, color: "--c-clarify",
    say: "Clarify. Restate the problem in your own words, then ask about inputs, sizes and edge cases.",
    tips: [
      "Repeat the problem back in one or two sentences.",
      "Ask: how big can the input get? Can it be empty? Negative numbers? Duplicates?",
      "Walk through one small example by hand and agree on the expected output.",
      "Write the function signature before moving on.",
    ],
  },
  {
    id: "approach", name: "Approach", share: 0.22, color: "--c-approach",
    say: "Approach. Say the brute force first, then improve it. State time and space before you code.",
    tips: [
      "Say the brute-force idea out loud, with its cost.",
      "Look for the bottleneck: is there a hash map, two pointers, sort, heap or BFS that removes it?",
      "Name the time and space complexity of the plan you pick.",
      "Get a nod from the interviewer before writing code.",
    ],
  },
  {
    id: "code", name: "Code", share: 0.49, color: "--c-code",
    say: "Code. Write it top-down, keep talking, and use clear names.",
    tips: [
      "Talk while you type: say what each block is for.",
      "Use helper functions with clear names instead of one long loop.",
      "Leave a short TODO for edge cases instead of stalling on them.",
      "If you get stuck, say what you are trying and step back to the example.",
    ],
  },
  {
    id: "test", name: "Test", share: 0.18, color: "--c-test",
    say: "Test. Trace your example through the code line by line, then try the edge cases.",
    tips: [
      "Trace the small example through the code by hand, tracking each variable.",
      "Try the edges: empty input, one element, all the same, very large.",
      "Fix bugs out loud: say what was wrong and why the fix works.",
      "Finish by restating the final time and space complexity.",
    ],
  },
];

const RUBRIC = [
  { id: "comm", name: "Communication", hint: "Thought out loud, checked in, easy to follow." },
  { id: "solve", name: "Problem solving", hint: "Found a good approach and could justify it." },
  { id: "code", name: "Code", hint: "Correct, readable, sensible names, no big rewrites." },
  { id: "test", name: "Testing", hint: "Traced an example, caught bugs, covered edge cases." },
];

// Problems are written in our own words; they are the classic shapes every prep list has.
const PROBLEMS = [
  ["easy", "Given an array of numbers and a target, return the indices of two numbers that add up to the target."],
  ["easy", "Check whether a string of brackets ( ) [ ] { } is balanced."],
  ["easy", "Reverse a singly linked list in place."],
  ["easy", "Given a sorted array with duplicates, remove the duplicates in place and return the new length."],
  ["easy", "Decide whether two strings are anagrams of each other."],
  ["easy", "Find the maximum depth of a binary tree."],
  ["easy", "Merge two sorted linked lists into one sorted list."],
  ["easy", "Given daily stock prices, find the best profit from one buy followed by one sell."],
  ["medium", "Find the length of the longest substring without repeating characters."],
  ["medium", "Group a list of words so that anagrams end up together."],
  ["medium", "Return the k most frequent elements in an array."],
  ["medium", "Count the islands in a grid of '1' (land) and '0' (water), where land connects up, down, left and right."],
  ["medium", "Given a list of intervals, merge all the ones that overlap."],
  ["medium", "Return an array where each element is the product of all the other elements, without using division."],
  ["medium", "Design an LRU cache with get and put in O(1) time."],
  ["medium", "Given courses and their prerequisites, decide whether all courses can be finished."],
  ["medium", "Find the smallest number of coins that adds up to an amount, given coin values."],
  ["medium", "Search for a target in a sorted array that has been rotated at an unknown point."],
  ["medium", "Check whether a binary tree is a valid binary search tree."],
  ["hard", "Merge k sorted linked lists into one sorted list."],
  ["hard", "Find the median of a stream of numbers as they arrive."],
  ["hard", "Find the smallest window in string S that contains every character of string T."],
  ["hard", "Given a heightmap of bars, compute how much rain water is trapped between them."],
  ["hard", "Serialize a binary tree to a string and deserialize it back."],
  ["hard", "Find the shortest transformation from one word to another, changing one letter at a time, where every step is in a dictionary."],
];

// ---- State ----------------------------------------------------------------
const saved = store.get(KEY.settings, {});
const state = {
  total: saved.total || 45,
  mins: saved.mins || null,     // per-phase minutes
  voice: saved.voice ?? true,
  chime: saved.chime ?? true,
  level: saved.level || "any",
  problemIdx: -1,
  // run
  running: false,
  paused: false,
  phase: 0,
  phaseStart: 0,                // ms timestamp the current (unpaused) stretch began
  phaseBank: 0,                 // ms already spent in this phase before the current stretch
  actual: [0, 0, 0, 0],         // ms per phase
  fired: new Set(),             // nudges already spoken
  timer: null,
  scores: {},
};

function splitMinutes(total) {
  const m = PHASES.map((p) => Math.max(1, Math.round(total * p.share)));
  m[2] += total - m.reduce((a, b) => a + b, 0); // keep the sum exact, adjust Code
  return m;
}
if (!Array.isArray(state.mins) || state.mins.length !== 4) state.mins = splitMinutes(state.total);

function saveSettings() {
  store.set(KEY.settings, { total: state.total, mins: state.mins, voice: state.voice, chime: state.chime, level: state.level });
}

// ---- Helpers --------------------------------------------------------------
function fmt(ms) {
  const neg = ms < 0;
  const s = Math.floor(Math.abs(ms) / 1000);
  const str = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  return neg ? `+${str}` : str;
}
function fmtMin(ms) {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
function phaseColor(i) { return `var(${PHASES[i].color})`; }

function speak(text) {
  $("#announce").textContent = text;
  if (!state.voice || !("speechSynthesis" in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.02;
    speechSynthesis.speak(u);
  } catch { /* no voice available */ }
}

let audio = null;
function chime(kind = "change") {
  if (!state.chime) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const notes = kind === "over" ? [440, 370] : kind === "done" ? [523, 659, 784] : [660, 880];
    notes.forEach((f, i) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      const t = audio.currentTime + i * 0.16;
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + 0.4);
    });
  } catch { /* audio blocked */ }
}

// ---- Setup screen ---------------------------------------------------------
function renderPresets() {
  document.querySelectorAll(".presets button").forEach((b) => {
    b.setAttribute("aria-pressed", String(Number(b.dataset.total) === state.total && sum(state.mins) === state.total));
  });
}
const sum = (a) => a.reduce((x, y) => x + y, 0);

function renderSplit() {
  const box = $("#split");
  box.innerHTML = "";
  PHASES.forEach((p, i) => {
    const label = document.createElement("label");
    label.style.setProperty("--pc", phaseColor(i));
    label.innerHTML = `${p.name} <span class="mins">minutes</span>`;
    const input = document.createElement("input");
    input.type = "number"; input.min = "1"; input.max = "90"; input.inputMode = "numeric";
    input.value = state.mins[i];
    input.setAttribute("aria-label", `${p.name} minutes`);
    input.addEventListener("input", () => {
      const v = Math.max(1, Math.min(90, Math.round(Number(input.value) || 1)));
      state.mins[i] = v;
      state.total = sum(state.mins);
      renderTotals(); renderPresets(); saveSettings();
    });
    label.append(input);
    box.append(label);
  });
  renderTotals();
}
function renderTotals() { $("#splitTotal").textContent = `Total: ${sum(state.mins)} minutes`; }

function problemPool() {
  return PROBLEMS.map((p, i) => ({ i, level: p[0], text: p[1] })).filter((p) => state.level === "any" || p.level === state.level);
}
function pickProblem() {
  const pool = problemPool().filter((p) => p.i !== state.problemIdx);
  const p = pool[Math.floor(Math.random() * pool.length)];
  state.problemIdx = p.i;
  renderProblem();
}
function renderProblem() {
  const [level, text] = PROBLEMS[state.problemIdx];
  const el = $("#problemText");
  el.innerHTML = "";
  const tag = document.createElement("span");
  tag.className = "tag"; tag.textContent = level;
  el.append(tag, document.createTextNode(text));
}
function currentProblem() {
  const own = $("#ownProblem").value.trim();
  if (own) return { level: "own", text: own };
  const [level, text] = PROBLEMS[state.problemIdx];
  return { level, text };
}

// ---- Running --------------------------------------------------------------
function elapsedInPhase() {
  return state.phaseBank + (state.paused ? 0 : Date.now() - state.phaseStart);
}
function totalElapsed() {
  return state.actual.reduce((a, b, i) => a + (i === state.phase ? 0 : b), 0) + elapsedInPhase();
}

function show(id) {
  ["#setup", "#run", "#score"].forEach((s) => { $(s).hidden = s !== id; });
}

function startInterview() {
  state.running = true;
  state.paused = false;
  state.phase = 0;
  state.actual = [0, 0, 0, 0];
  state.problem = currentProblem();
  state.startedAt = Date.now();
  state.fiveSaid = false;
  $("#runProblem").textContent = state.problem.text;
  show("#run");
  $("#history").hidden = true;
  enterPhase(0);
  clearInterval(state.timer);
  state.timer = setInterval(tick, 250);
  $("#next").focus();
}

function enterPhase(i) {
  state.phase = i;
  state.phaseStart = Date.now();
  state.phaseBank = 0;
  state.fired = new Set();
  const p = PHASES[i];
  const run = $("#run");
  run.style.setProperty("--pc", phaseColor(i));
  $("#phaseName").textContent = `${i + 1}. ${p.name}`;
  $("#tipsTitle").textContent = `${p.name}: do this now`;
  const ul = $("#tips"); ul.innerHTML = "";
  p.tips.forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.append(li); });
  $("#next").textContent = i === PHASES.length - 1 ? "Finish ✓" : `Next: ${PHASES[i + 1].name} →`;
  renderTrack();
  chime("change");
  speak(`${p.say} You have ${state.mins[i]} minute${state.mins[i] === 1 ? "" : "s"}.`);
  tick();
}

function renderTrack() {
  const ol = $("#track"); ol.innerHTML = "";
  PHASES.forEach((p, i) => {
    const li = document.createElement("li");
    li.style.setProperty("--pc", phaseColor(i));
    li.textContent = p.name;
    if (i < state.phase) { li.className = "done"; li.title = `took ${fmtMin(state.actual[i])}`; }
    if (i === state.phase) { li.className = "now"; li.setAttribute("aria-current", "step"); }
    ol.append(li);
  });
}

function nudge(key, text, sound) {
  if (state.fired.has(key)) return;
  state.fired.add(key);
  if (sound) chime(sound);
  speak(text);
}

function tick() {
  if (!state.running) return;
  const plan = state.mins[state.phase] * 60000;
  const spent = elapsedInPhase();
  const left = plan - spent;
  const p = PHASES[state.phase];

  const clock = $("#clock");
  clock.textContent = fmt(left);
  clock.classList.toggle("over", left < 0);
  clock.classList.toggle("low", left >= 0 && left <= 60000);
  $("#clockSub").textContent = state.paused ? "paused" : left < 0 ? `over time in ${p.name}` : "left in this phase";
  const bar = $("#phaseBar");
  bar.style.width = `${Math.min(100, (spent / plan) * 100)}%`;
  bar.classList.toggle("over", left < 0);

  const totalPlan = sum(state.mins) * 60000;
  const tLeft = totalPlan - totalElapsed();
  $("#overall").textContent = tLeft >= 0 ? `${fmt(tLeft)} left in the interview` : `${fmt(tLeft)} past the interview time`;
  document.title = `${fmt(left)} · ${p.name} · Mock Interview Clock`;

  if (state.paused) return;

  // Spoken nudges for this phase.
  if (plan >= 4 * 60000 && spent >= plan / 2) nudge("half", `Halfway through ${p.name}.${state.phase === 2 ? " Keep talking while you code." : ""}`);
  if (plan > 90000 && left <= 60000 && left > 0) nudge("one", `One minute left for ${p.name}.`, "change");
  if (left <= 0) {
    const nextName = PHASES[state.phase + 1]?.name;
    nudge("up", nextName ? `Time for ${p.name} is up. Wrap up and move to ${nextName}.` : "Time is up. Give your final complexity and wrap up.", "over");
  }
  if (left < 0) {
    const overMin = Math.floor(-left / 120000) * 2; // every 2 minutes over
    if (overMin >= 2) nudge(`over${overMin}`, `${overMin} minutes over on ${p.name}.`, "over");
  }
  // Overall reminder, once per run (not reset between phases).
  if (!state.fiveSaid && totalPlan > 10 * 60000 && tLeft <= 5 * 60000 && tLeft > 4 * 60000) {
    state.fiveSaid = true;
    speak("Five minutes left in the interview.");
  }
}

function togglePause() {
  if (!state.running) return;
  if (state.paused) {
    state.paused = false;
    state.phaseStart = Date.now();
    $("#pause").textContent = "Pause";
  } else {
    state.phaseBank = elapsedInPhase();
    state.paused = true;
    $("#pause").textContent = "Resume";
  }
  $("#run").classList.toggle("paused", state.paused);
  $("#announce").textContent = state.paused ? "Paused" : "Resumed";
  tick();
}

function nextPhase() {
  if (!state.running) return;
  state.actual[state.phase] = elapsedInPhase();
  if (state.phase < PHASES.length - 1) {
    if (state.paused) togglePause();
    enterPhase(state.phase + 1);
  } else {
    finish();
  }
}

function finish() {
  if (!state.running) return;
  state.actual[state.phase] = elapsedInPhase();
  state.running = false;
  state.paused = false;
  $("#run").classList.remove("paused");
  $("#pause").textContent = "Pause";
  clearInterval(state.timer);
  document.title = "Mock Interview Clock";
  chime("done");
  speak("Interview over. Score yourself honestly while it is fresh.");
  renderScore();
  show("#score");
  $("#score h2").setAttribute("tabindex", "-1");
  $("#score h2").focus();
}

// ---- Score ----------------------------------------------------------------
function renderScore() {
  const tb = $("#timesBody"); tb.innerHTML = "";
  PHASES.forEach((p, i) => {
    const tr = document.createElement("tr");
    const plan = state.mins[i] * 60000;
    const act = state.actual[i];
    const d = act - plan;
    const skipped = i > state.phase || (act === 0 && i !== state.phase);
    tr.innerHTML = `<td>${p.name}</td><td>${state.mins[i]}:00</td><td>${skipped ? "–" : fmtMin(act)}</td><td class="diff"></td>`;
    tr.firstElementChild.style.setProperty("--pc", phaseColor(i));
    const td = tr.lastElementChild;
    if (!skipped && Math.abs(d) >= 30000) {
      td.textContent = d > 0 ? `${fmtMin(d)} over` : `${fmtMin(-d)} under`;
      td.classList.add(d > 0 ? "over" : "under");
    } else if (!skipped) td.textContent = "on time";
    tb.append(tr);
  });

  state.scores = {};
  const box = $("#rubric"); box.innerHTML = "";
  RUBRIC.forEach((r) => {
    const fs = document.createElement("fieldset");
    fs.innerHTML = `<legend>${r.name}</legend><p class="hint">${r.hint}</p>`;
    const pips = document.createElement("div"); pips.className = "pips";
    [1, 2, 3, 4].forEach((n) => {
      const l = document.createElement("label");
      l.innerHTML = `<input type="radio" name="r-${r.id}" value="${n}"><span>${n}</span>`;
      l.querySelector("input").setAttribute("aria-label", `${r.name} ${n} of 4`);
      l.querySelector("input").addEventListener("change", () => { state.scores[r.id] = n; renderTotal(); });
      pips.append(l);
    });
    fs.append(pips);
    box.append(fs);
  });
  $("#note").value = "";
  renderTotal();
}

function renderTotal() {
  const vals = Object.values(state.scores);
  const t = vals.reduce((a, b) => a + b, 0);
  const verdict = vals.length < RUBRIC.length ? "" :
    t >= 14 ? " · strong round" : t >= 11 ? " · solid, a few gaps" : t >= 8 ? " · keep practising" : " · rough one, that's how you learn";
  $("#totalScore").textContent = `${t} / 16${verdict}`;
}

function saveRound() {
  const hist = store.get(KEY.history, []);
  hist.unshift({
    at: Date.now(),
    problem: state.problem.text.slice(0, 160),
    level: state.problem.level,
    planned: state.mins.slice(),
    actual: state.actual.map((ms) => Math.round(ms / 1000)),
    scores: { ...state.scores },
    note: $("#note").value.trim().slice(0, 300),
  });
  store.set(KEY.history, hist.slice(0, 50));
  show("#setup");
  pickProblem();
  renderHistory();
  $("#start").focus();
}

// ---- History --------------------------------------------------------------
function renderHistory() {
  const hist = store.get(KEY.history, []);
  const sec = $("#history");
  sec.hidden = hist.length === 0;
  const ul = $("#historyList"); ul.innerHTML = "";
  hist.slice(0, 10).forEach((h) => {
    const li = document.createElement("li");
    const scored = Object.values(h.scores || {});
    const pts = scored.length ? `${scored.reduce((a, b) => a + b, 0)}/16` : "–";
    const mins = Math.round((h.actual || []).reduce((a, b) => a + b, 0) / 60);
    const when = new Date(h.at).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    const a = document.createElement("span"); a.className = "when"; a.textContent = `${when} · ${mins} min`;
    const b = document.createElement("span"); b.className = "what"; b.textContent = h.problem; b.title = h.problem;
    const c = document.createElement("span"); c.className = "pts"; c.textContent = pts;
    li.append(a, b, c);
    if (h.note) { const n = document.createElement("span"); n.className = "note"; n.textContent = `Next time: ${h.note}`; li.append(n); }
    ul.append(li);
  });
}

// ---- Wire up --------------------------------------------------------------
document.querySelectorAll(".presets button").forEach((b) => b.addEventListener("click", () => {
  state.total = Number(b.dataset.total);
  state.mins = splitMinutes(state.total);
  renderSplit(); renderPresets(); saveSettings();
}));
$("#level").value = state.level;
$("#level").addEventListener("change", (e) => { state.level = e.target.value; saveSettings(); pickProblem(); });
$("#shuffle").addEventListener("click", pickProblem);
$("#voice").checked = state.voice;
$("#chime").checked = state.chime;
$("#voice").addEventListener("change", (e) => { state.voice = e.target.checked; if (!state.voice) try { speechSynthesis.cancel(); } catch {} saveSettings(); });
$("#chime").addEventListener("change", (e) => { state.chime = e.target.checked; saveSettings(); });
$("#start").addEventListener("click", startInterview);
$("#pause").addEventListener("click", togglePause);
$("#next").addEventListener("click", nextPhase);
$("#end").addEventListener("click", finish);
$("#save").addEventListener("click", saveRound);
$("#clear").addEventListener("click", () => {
  if (confirm("Clear all past rounds from this browser?")) { store.set(KEY.history, []); renderHistory(); }
});

document.addEventListener("keydown", (e) => {
  if (!state.running || e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "textarea" || tag === "input" || tag === "select") return;
  if (e.key === " ") { e.preventDefault(); togglePause(); }
  else if (e.key === "n" || e.key === "N") { e.preventDefault(); nextPhase(); }
  else if (e.key === "Escape") { e.preventDefault(); finish(); }
});

// Keep the clock honest when the tab comes back from the background.
document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });

renderSplit();
renderPresets();
pickProblem();
renderHistory();
