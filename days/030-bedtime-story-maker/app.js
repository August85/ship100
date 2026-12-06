// Bedtime Story Maker: Day 30 of Ship 100.
// Plain ES module, no build step, no network calls. Stories come from templates in story.js;
// read-aloud uses the browser's built-in speech (Web Speech API), one sentence at a time.

import { ANIMALS, PLACES, FEELINGS, LESSONS, makeStory, sentences, byId } from "./story.js";

const $ = (s) => document.querySelector(s);
const GROUPS = { animal: ANIMALS, place: PLACES, feeling: FEELINGS, lesson: LESSONS };
const KEYS = { animal: "a", place: "p", feeling: "f", lesson: "l" };
const synth = "speechSynthesis" in window ? window.speechSynthesis : null;

const store = {
  get(k, d) { try { const v = localStorage.getItem("bsm." + k); return v === null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("bsm." + k, v); } catch { /* private mode: fine */ } },
};

// ---------- picker ----------
for (const [group, list] of Object.entries(GROUPS)) {
  const box = document.querySelector(`.chips[data-group="${group}"]`);
  box.innerHTML = list.map((x) => {
    const label = x.label || (group === "animal" ? `${x.name} the ${x.kind}` : x.short);
    return `<label class="chip"><input type="radio" name="${group}" value="${x.id}"><span><b aria-hidden="true">${x.emoji}</b>${label}</span></label>`;
  }).join("");
}

const form = $("#picker");
const childInput = $("#child");
childInput.value = store.get("child", "");
childInput.addEventListener("input", () => store.set("child", childInput.value.trim()));

function setPicks(p) {
  for (const g of Object.keys(GROUPS)) {
    const el = form.querySelector(`input[name="${g}"][value="${p[g]}"]`) || form.querySelector(`input[name="${g}"]`);
    el.checked = true;
  }
}
function getPicks() {
  const p = {};
  for (const g of Object.keys(GROUPS)) p[g] = form.querySelector(`input[name="${g}"]:checked`)?.value || GROUPS[g][0].id;
  return p;
}
const randomOf = (arr) => arr[Math.floor(Math.random() * arr.length)];
const newSeed = () => 1000 + Math.floor(Math.random() * 9000);

// ---------- story render ----------
let picks, seed, story, sents = [], idx = 0;

function build(p, s, { scroll = true } = {}) {
  picks = p; seed = s;
  const child = childInput.value.trim().replace(/[^\p{L}\p{M}' -]/gu, "").slice(0, 24);
  story = makeStory({ ...p, seed, child });
  $("#storyTitle").textContent = story.title;
  const mins = Math.max(2, Math.round(story.wordCount / 120));
  $("#storyMeta").textContent = `About ${mins} minutes · ${story.wordCount} words · Story #${seed} · with ${story.friend.name} the ${story.friend.kind}`;
  const text = $("#storyText");
  text.innerHTML = "";
  sents = [];
  story.paragraphs.forEach((para) => {
    const pEl = document.createElement("p");
    sentences(para).forEach((t, si, arr) => {
      const span = document.createElement("span");
      span.className = "s";
      span.textContent = t;
      const i = sents.length;
      span.addEventListener("click", () => { idx = i; if (synth) play(); });
      pEl.append(span, si < arr.length - 1 ? " " : "");
      sents.push({ text: t, el: span, last: si === arr.length - 1 });
    });
    text.append(pEl);
  });
  idx = 0;
  $("#reader").hidden = false;
  const q = new URLSearchParams();
  for (const g of Object.keys(GROUPS)) q.set(KEYS[g], p[g]);
  q.set("s", seed);
  history.replaceState(null, "", "?" + q.toString());
  if (scroll) $("#reader").scrollIntoView({ behavior: "smooth", block: "start" });
}

form.addEventListener("submit", (e) => { e.preventDefault(); stop(); build(getPicks(), newSeed()); });
$("#surprise").addEventListener("click", () => {
  const p = {};
  for (const [g, list] of Object.entries(GROUPS)) p[g] = randomOf(list).id;
  setPicks(p); stop(); build(p, newSeed());
});
$("#again").addEventListener("click", () => {
  stop(); build(picks, newSeed(), { scroll: false });
  $("#storyTitle").scrollIntoView({ behavior: "smooth", block: "center" });
});
$("#edit").addEventListener("click", () => {
  form.scrollIntoView({ behavior: "smooth" });
  form.querySelector("input:checked")?.focus({ preventScroll: true });
});
$("#copy").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  try { await navigator.clipboard.writeText(location.href); btn.textContent = "✅ Link copied"; }
  catch { btn.textContent = "Copy the address bar"; }
  setTimeout(() => (btn.textContent = "🔗 Copy link"), 1800);
});

// ---------- voices ----------
const voiceSel = $("#voice"), rateSel = $("#rate"), timerSel = $("#timer"), keepGoing = $("#keepgoing");
rateSel.value = store.get("rate", "0.85");
timerSel.value = store.get("timer", "10");
keepGoing.checked = store.get("keep", "1") === "1";
rateSel.addEventListener("change", () => store.set("rate", rateSel.value));
keepGoing.addEventListener("change", () => store.set("keep", keepGoing.checked ? "1" : "0"));

const PREFERRED = /samantha|karen|moira|serena|kate|tessa|google uk english female|google us english|aria|jenny|libby|sonia/i;
let voices = [];
function loadVoices() {
  if (!synth) return;
  const lang = (navigator.language || "en").slice(0, 2).toLowerCase();
  voices = synth.getVoices().filter((v) => { const l = v.lang.toLowerCase(); return l.startsWith("en") || l.startsWith(lang); });
  voices.sort((a, b) => (PREFERRED.test(b.name) - PREFERRED.test(a.name)) || (b.localService - a.localService));
  const saved = store.get("voice", "");
  voiceSel.replaceChildren(...(voices.length
    ? voices.map((v) => new Option(`${v.name} (${v.lang})`, v.name))
    : [new Option("Default voice", "")]));
  if (saved && voices.some((v) => v.name === saved)) voiceSel.value = saved;
}
voiceSel.addEventListener("change", () => store.set("voice", voiceSel.value));
if (synth) { loadVoices(); synth.addEventListener?.("voiceschanged", loadVoices); }
else { $("#noSpeech").hidden = false; $("#play").disabled = true; $("#stop").disabled = true; voiceSel.disabled = true; }

// ---------- reading ----------
let playing = false, run = 0, timerEnd = 0, tick = 0, expired = false;
const playBtn = $("#play"), reader = $("#reader"), dimmer = $("#dimmer");

function highlight(i) {
  sents.forEach((s, j) => s.el.classList.toggle("now", j === i));
  if (i >= 0 && sents[i] && dimmer.hidden) sents[i].el.scrollIntoView({ behavior: "smooth", block: "center" });
}

function speakAt(i, myRun) {
  if (myRun !== run || !playing) return;
  if (i >= sents.length) return storyEnded(myRun);
  idx = i;
  highlight(i);
  const u = new SpeechSynthesisUtterance(sents[i].text);
  const v = voices.find((x) => x.name === voiceSel.value);
  if (v) { u.voice = v; u.lang = v.lang; }
  u.rate = Number(rateSel.value);
  // Fade the voice down over the last 45 seconds of the sleep timer.
  if (timerEnd) u.volume = Math.max(0.25, Math.min(1, (timerEnd - Date.now()) / 45000));
  let done = false;
  const next = () => {
    if (done) return; done = true;
    if (myRun !== run || !playing) return;
    if (expired) return goodnight();
    setTimeout(() => speakAt(i + 1, myRun), sents[i].last ? 1100 : 450);
  };
  u.onend = next;
  u.onerror = (e) => { if (e.error !== "interrupted" && e.error !== "canceled") next(); };
  synth.speak(u);
}

function play() {
  if (!synth || !sents.length) return;
  synth.cancel();
  run++;
  playing = true; expired = false;
  reader.classList.add("reading");
  playBtn.textContent = "❚❚ Pause";
  startTimer();
  speakAt(idx, run);
}

function pause() {
  run++;
  playing = false;
  synth?.cancel();
  reader.classList.remove("reading");
  playBtn.textContent = "▶ Resume";
}

function stop() {
  if (!synth) return;
  pause();
  idx = 0;
  highlight(-1);
  playBtn.textContent = "▶ Read aloud";
  clearTimer();
}

function storyEnded(myRun) {
  const left = timerEnd ? timerEnd - Date.now() : 0;
  if (timerEnd && keepGoing.checked && left > 45000) {
    // Next story: same animal, place and feeling; the next lesson, so it isn't a repeat.
    const li = LESSONS.findIndex((l) => l.id === picks.lesson);
    const p = { ...picks, lesson: LESSONS[(li + 1) % LESSONS.length].id };
    setPicks(p);
    build(p, newSeed(), { scroll: false });
    setTimeout(() => { if (myRun === run && playing) speakAt(0, myRun); }, 2500);
    return;
  }
  playing = false;
  reader.classList.remove("reading");
  highlight(-1);
  idx = 0;
  playBtn.textContent = "▶ Read again";
  if (timerEnd) goodnight();
}

function goodnight() {
  pause();
  clearTimer();
  idx = 0;
  highlight(-1);
  playBtn.textContent = "▶ Read aloud";
  showDimmer("Goodnight. Sleep tight. 🌟");
}

// ---------- sleep timer ----------
const timerLeft = $("#timerLeft"), dimText = $("#dimText");
const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const shh = () => (timerEnd ? `Shh… story time. ${fmt(timerEnd - Date.now())}` : "Shh… story time.");

function startTimer() {
  const mins = Number(timerSel.value);
  if (!mins) { clearTimer(); return; }
  if (timerEnd) return; // resuming keeps the same end time
  timerEnd = Date.now() + mins * 60000;
  clearInterval(tick);
  tick = setInterval(updateTimer, 1000);
  updateTimer();
}
function clearTimer() { clearInterval(tick); tick = 0; timerEnd = 0; timerLeft.textContent = ""; }
function updateTimer() {
  if (!timerEnd) return;
  const left = timerEnd - Date.now();
  timerLeft.textContent = `Sleep timer: ${fmt(left)} left`;
  if (!dimmer.hidden) dimText.textContent = shh();
  if (left <= 0 && !expired) {
    expired = true; // let the current sentence finish, then say goodnight
    clearInterval(tick);
    if (!playing) goodnight();
  }
}
timerSel.addEventListener("change", () => {
  store.set("timer", timerSel.value);
  clearTimer();
  if (playing) startTimer();
});

// ---------- dim screen ----------
function showDimmer(text) { dimText.textContent = text || shh(); dimmer.hidden = false; dimmer.focus(); }
function hideDimmer() { dimmer.hidden = true; $("#dim").focus(); }
$("#dim").addEventListener("click", () => showDimmer());
dimmer.addEventListener("click", hideDimmer);
dimmer.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); hideDimmer(); }
});

playBtn.addEventListener("click", () => (playing ? pause() : play()));
$("#stop").addEventListener("click", stop);

// Space bar plays and pauses, unless you're typing or on a control.
document.addEventListener("keydown", (e) => {
  if (e.key !== " " || reader.hidden || !dimmer.hidden) return;
  if (e.target.closest("input, select, textarea, button, a, label")) return;
  e.preventDefault();
  playing ? pause() : play();
});
window.addEventListener("pagehide", () => synth?.cancel());

// ---------- start ----------
const q = new URLSearchParams(location.search);
const initial = { animal: "bunny", place: "forest", feeling: "scared", lesson: "brave" };
if (q.get("a")) for (const g of Object.keys(GROUPS)) initial[g] = byId(GROUPS[g], q.get(KEYS[g])).id;
setPicks(initial);
const s0 = Math.floor(Number(q.get("s")));
if (q.get("a") && s0 > 0) build(initial, Math.min(99999, s0), { scroll: false });
