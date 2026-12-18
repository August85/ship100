// Feelings Faces: Day 36 of Ship 100.
// Plain ES module, no build step, no network. Only the level, stars, sound and chart settings live in localStorage.

const $ = (s) => document.querySelector(s);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- storage ----------
const KEY = "ship100-feelings-faces";
function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: fine */ }
}
const state = Object.assign(
  { level: 0, stars: 0, sound: true, tone: "mix", title: "How do I feel?", tips: true, today: true },
  load()
);

// ---------- feelings ----------
const FEELINGS = {
  happy: {
    word: "Happy", color: "#f5b400",
    look: "Big smile, bright eyes, rosy cheeks.",
    tip: "Share it! Smile, hug, or tell someone.",
  },
  sad: {
    word: "Sad", color: "#3b82f6",
    look: "Eyebrows go up in the middle, the mouth turns down, maybe a tear.",
    tip: "Ask for a hug or cuddle a teddy.",
  },
  angry: {
    word: "Angry", color: "#e5484d",
    look: "Eyebrows push down into a V, the mouth goes tight.",
    tip: "Stop. Take a big breath. Count to five.",
  },
  scared: {
    word: "Scared", color: "#8e4ec6",
    look: "Wide eyes, worried eyebrows, a wobbly mouth.",
    tip: "Hold a grown-up's hand. You are safe.",
  },
  surprised: {
    word: "Surprised", color: "#f76b15",
    look: "Eyebrows jump up high, big round eyes, mouth makes an O.",
    tip: "Wow! Take a breath and look again.",
  },
  sleepy: {
    word: "Sleepy", color: "#5b7c99",
    look: "Heavy eyelids, a big yawn, Z Z Z.",
    tip: "Snuggle up and rest.",
  },
  silly: {
    word: "Silly", color: "#30a46c",
    look: "A wink, a grin, and the tongue sticks out!",
    tip: "Giggle away, and check your friends are having fun too.",
  },
  shy: {
    word: "Shy", color: "#e93d82",
    look: "Looks away, pink cheeks, a small smile.",
    tip: "Take your time. A little wave is a great hello.",
  },
};
const IDS = Object.keys(FEELINGS);
// Feelings that a story could reasonably blur into: never offered side by side in story rounds.
const CLOSE = {
  happy: ["silly", "surprised"], silly: ["happy"], surprised: ["scared", "happy"],
  scared: ["surprised", "shy"], shy: ["scared", "sad"], sad: ["shy"], angry: [], sleepy: [],
};

// ---------- people ----------
const TONES = ["#f9d9bd", "#eebb8f", "#d39a6a", "#a86b44", "#6e4429"];
const HAIR = { dark: "#2a1a12", brown: "#6b3e1f", black: "#14100d", ginger: "#b5562a", blonde: "#d9a441" };
const KIDS = [
  { name: "Mia", she: true, tone: 1, hair: "dark", style: "puffs" },
  { name: "Leo", she: false, tone: 3, hair: "black", style: "short" },
  { name: "Ava", she: true, tone: 4, hair: "black", style: "puffs" },
  { name: "Sam", she: false, tone: 0, hair: "ginger", style: "short" },
  { name: "Zara", she: true, tone: 2, hair: "brown", style: "puffs" },
  { name: "Kai", she: false, tone: 2, hair: "dark", style: "short" },
  { name: "Lily", she: true, tone: 0, hair: "blonde", style: "puffs" },
  { name: "Omar", she: false, tone: 3, hair: "dark", style: "short" },
];
const LOOKS = KIDS.map(({ tone, hair, style }) => ({ tone, hair, style }));

// ---------- stories ----------
// {N} name, {sub} she/he, {pos} her/his
const STORIES = [
  ["happy", "🤗", "{N} gets a big hug from Grandma."],
  ["happy", "🎂", "It's {N}'s birthday, and here comes the cake!"],
  ["happy", "🛝", "{N} is playing at the park with a best friend."],
  ["sad", "🍦", "{N}'s ice cream fell on the ground."],
  ["sad", "👋", "{N}'s friend had to go home."],
  ["sad", "🧸", "{N} can't find {pos} favourite teddy."],
  ["angry", "🧱", "Someone knocked down {N}'s block tower."],
  ["angry", "🚗", "Somebody grabbed {N}'s toy car without asking."],
  ["scared", "⛈️", "BOOM! There's loud thunder outside {N}'s window."],
  ["scared", "🐕", "A big dog runs at {N}, barking loudly."],
  ["surprised", "🎁", "{N} opens a box and a puppy pops out!"],
  ["surprised", "🎉", "{N} opens the door and everyone shouts SURPRISE!"],
  ["sleepy", "🌙", "It's late at night and {N} keeps yawning."],
  ["sleepy", "🛏️", "{N} played all day long. Now it's bedtime."],
  ["silly", "🥞", "{N} puts a pancake on {pos} head like a hat!"],
  ["silly", "🪞", "{N} pulls funny faces in the mirror."],
  ["shy", "🏫", "It's {N}'s first day at a new school."],
  ["shy", "👋", "A grown-up {N} doesn't know says hello."],
];

// ---------- face drawing ----------
const INK = "#24140c";
const mirrorX = (x) => 200 - x;
function brow(x1, y1, cx, cy, x2, y2, col) {
  const l = `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`;
  const r = `M${mirrorX(x1)} ${y1} Q${mirrorX(cx)} ${cy} ${mirrorX(x2)} ${y2}`;
  return `<path d="${l}" /><path d="${r}" />`.replaceAll("<path", `<path fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round"`);
}
function eye(cx, cy, { rx = 13, ry = 14, pr = 7, dx = 0, dy = 1 } = {}) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${INK}" stroke-width="3"/>` +
    `<circle cx="${cx + dx}" cy="${cy + dy}" r="${pr}" fill="${INK}"/>` +
    `<circle cx="${cx + dx + pr * 0.35}" cy="${cy + dy - pr * 0.4}" r="${Math.max(1.6, pr * 0.32)}" fill="#fff"/>`;
}
const BROWS = {
  neutral: [58, 88, 72, 84, 86, 88],
  happy: [58, 86, 72, 77, 86, 85],
  sad: [58, 88, 72, 85, 86, 77],
  angry: [56, 80, 72, 86, 88, 95],
  scared: [58, 80, 72, 74, 86, 70],
  surprised: [58, 79, 72, 65, 86, 75],
  sleepy: [58, 91, 72, 89, 86, 91],
  silly: [58, 84, 72, 75, 86, 83],
  shy: [58, 89, 72, 85, 86, 82],
};

function faceSVG(feeling, look = LOOKS[0], label) {
  const skin = TONES[look.tone] ?? TONES[1];
  const hair = HAIR[look.hair] ?? HAIR.dark;
  const browCol = look.tone >= 3 || look.hair === "blonde" ? "#120a06" : hair;
  const L = 72, R = 128, EY = 108;
  let back = "", eyes = "", mouth = "", extra = "";

  if (look.style === "puffs") {
    back += `<circle cx="38" cy="46" r="27" fill="${hair}"/><circle cx="162" cy="46" r="27" fill="${hair}"/>`;
  }
  back += `<circle cx="23" cy="116" r="14" fill="${skin}" stroke="rgba(0,0,0,.18)" stroke-width="2"/>` +
    `<circle cx="177" cy="116" r="14" fill="${skin}" stroke="rgba(0,0,0,.18)" stroke-width="2"/>`;
  const head = `<circle cx="100" cy="110" r="78" fill="${skin}" stroke="rgba(0,0,0,.18)" stroke-width="2"/>`;
  const cap = `<path d="M22 106 C12 42 60 18 100 20 C140 18 188 42 178 106 C172 82 160 66 142 60 C124 72 78 72 58 60 C40 68 28 84 22 106Z" fill="${hair}"/>`;
  const blush = (rx, ry, op) =>
    `<ellipse cx="52" cy="140" rx="${rx}" ry="${ry}" fill="#ff6f91" opacity="${op}"/><ellipse cx="148" cy="140" rx="${rx}" ry="${ry}" fill="#ff6f91" opacity="${op}"/>`;
  const stroke = (d, w = 6) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  switch (feeling) {
    case "happy":
      eyes = eye(L, EY) + eye(R, EY);
      mouth = `<path d="M64 138 Q100 186 136 138 Q100 150 64 138Z" fill="#7a1f1f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` +
        `<ellipse cx="100" cy="156" rx="13" ry="5" fill="#ff8fa3"/>`;
      extra = blush(12, 7, 0.5);
      break;
    case "sad":
      eyes = eye(L, EY, { dy: 5 }) + eye(R, EY, { dy: 5 });
      mouth = stroke("M76 162 Q100 140 124 162", 7);
      extra = `<path d="M66 126 Q57 141 66 146 Q75 141 66 126Z" fill="#5ab0ff" stroke="#2f7fd1" stroke-width="2"/>`;
      break;
    case "angry": {
      eyes = eye(L, EY, { dy: 3 }) + eye(R, EY, { dy: 3 });
      // eyelids pressed down toward the middle
      const lid = (xo, xi) =>
        `<polygon points="${xo},86 ${xi},86 ${xi},106 ${xo},97" fill="${skin}"/>` +
        `<line x1="${xo}" y1="97" x2="${xi}" y2="106" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
      eyes += lid(57, 87) + lid(143, 113);
      mouth = `<rect x="78" y="146" width="44" height="16" rx="6" fill="#fff" stroke="${INK}" stroke-width="4"/>` +
        `<line x1="80" y1="154" x2="120" y2="154" stroke="${INK}" stroke-width="2.5"/>`;
      extra = `<circle cx="100" cy="110" r="78" fill="#ff2a2a" opacity=".10"/>`;
      break;
    }
    case "scared":
      eyes = eye(L, EY, { rx: 16, ry: 18, pr: 5, dy: 0 }) + eye(R, EY, { rx: 16, ry: 18, pr: 5, dy: 0 });
      mouth = `<path d="M76 160 Q82 146 90 154 Q100 144 110 154 Q118 146 124 160 Q100 170 76 160Z" fill="#7a1f1f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
      extra = `<path d="M156 64 Q147 79 156 84 Q165 79 156 64Z" fill="#8fd3ff" stroke="#3d9ad1" stroke-width="2"/>`;
      break;
    case "surprised":
      eyes = eye(L, EY, { rx: 16, ry: 18, pr: 8, dy: 0 }) + eye(R, EY, { rx: 16, ry: 18, pr: 8, dy: 0 });
      mouth = `<ellipse cx="100" cy="156" rx="12" ry="16" fill="#7a1f1f" stroke="${INK}" stroke-width="4"/>`;
      break;
    case "sleepy": {
      const sl = (cx) => eye(cx, EY, { dy: 6, pr: 6 }) +
        `<path d="M${cx - 15} ${EY + 1} A15 16 0 0 1 ${cx + 15} ${EY + 1} Z" fill="${skin}"/>` +
        `<line x1="${cx - 14}" y1="${EY + 1}" x2="${cx + 14}" y2="${EY + 1}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
      eyes = sl(L) + sl(R);
      mouth = `<ellipse cx="100" cy="155" rx="9" ry="11" fill="#7a1f1f" stroke="${INK}" stroke-width="4"/>`;
      extra = `<g font-family="ui-rounded, system-ui, sans-serif" font-weight="800" fill="#5b7c99" stroke="#fff" stroke-width="4" paint-order="stroke">` +
        `<text x="150" y="56" font-size="24">z</text><text x="166" y="34" font-size="34">Z</text></g>`;
      break;
    }
    case "silly":
      eyes = stroke(`M${L - 13} ${EY + 2} Q${L} ${EY - 12} ${L + 13} ${EY + 2}`, 6) + eye(R, EY, { dx: -3 });
      mouth = stroke("M68 140 Q100 172 132 140", 6) +
        `<path d="M90 152 Q88 182 103 180 Q118 178 114 151Z" fill="#ff7b93" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` +
        `<line x1="102" y1="158" x2="103" y2="172" stroke="#d94a68" stroke-width="3" stroke-linecap="round"/>`;
      extra = blush(11, 6, 0.45);
      break;
    case "shy":
      eyes = eye(L, EY, { dx: 6, dy: 4 }) + eye(R, EY, { dx: 6, dy: 4 });
      mouth = stroke("M88 152 Q100 160 112 150", 5);
      extra = blush(17, 11, 0.75) +
        `<g stroke="#e0436b" stroke-width="2.5" stroke-linecap="round"><line x1="44" y1="136" x2="40" y2="144"/><line x1="53" y1="136" x2="49" y2="144"/><line x1="62" y1="136" x2="58" y2="144"/>` +
        `<line x1="140" y1="136" x2="136" y2="144"/><line x1="149" y1="136" x2="145" y2="144"/><line x1="158" y1="136" x2="154" y2="144"/></g>`;
      break;
    default: // neutral
      eyes = eye(L, EY) + eye(R, EY);
      mouth = stroke("M84 152 Q100 155 116 152", 6);
  }
  const b = BROWS[feeling] || BROWS.neutral;
  const aria = label ? `role="img" aria-label="${label}"` : `aria-hidden="true"`;
  return `<svg class="face" viewBox="0 0 200 200" ${aria}>${back}${head}${cap}${extra}${eyes}${brow(...b, browCol)}${mouth}</svg>`;
}

// ---------- sound ----------
let audio;
function tone(freqs, dur = 0.12, type = "sine") {
  if (!state.sound) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    let t = audio.currentTime;
    for (const f of freqs) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + dur + 0.02);
      t += dur * 0.8;
    }
  } catch { /* no audio: fine */ }
}
const yay = () => tone([523, 659, 784, 1047], 0.13);
const hmm = () => tone([330, 262], 0.16, "triangle");
let voice;
function pickVoice() {
  try {
    const vs = speechSynthesis.getVoices().filter((v) => v.lang?.startsWith("en"));
    voice = vs.find((v) => /samantha|karen|moira|google us english|female/i.test(v.name)) || vs[0];
  } catch { /* no speech */ }
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(text) {
  if (!state.sound || !("speechSynthesis" in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.rate = 0.9; u.pitch = 1.1;
    speechSynthesis.speak(u);
  } catch { /* fine */ }
}

// ---------- helpers ----------
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fill = (s, kid) => s.replaceAll("{N}", kid.name).replaceAll("{sub}", kid.she ? "she" : "he").replaceAll("{pos}", kid.she ? "her" : "his");

// ---------- tabs ----------
const tabs = [...document.querySelectorAll('[role="tab"]')];
function showTab(tab, focus) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute("aria-selected", on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
  }
  if (focus) tab.focus();
  if (tab.id !== "tab-play") try { window.speechSynthesis?.cancel(); } catch {}
}
tabs.forEach((t, i) => {
  t.addEventListener("click", () => showTab(t));
  t.addEventListener("keydown", (e) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (d) { e.preventDefault(); showTab(tabs[(i + d + tabs.length) % tabs.length], true); }
  });
});

// ---------- game ----------
const LEVELS = [
  { name: "Find the face", kinds: ["find"], choices: 3 },
  { name: "How do they feel?", kinds: ["story"], choices: 3 },
  { name: "Mixed, four faces", kinds: ["find", "story"], choices: 4 },
];
const sceneEl = $("#scene"), promptEl = $("#prompt"), afterEl = $("#after"), choicesEl = $("#choices"), nextBtn = $("#next");
let round = null, lastStory = -1, lastAnswer = null;

function renderHud() {
  $("#level").textContent = state.level + 1;
  $("#levelName").textContent = "· " + LEVELS[state.level].name;
  const s = $("#stars");
  s.innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="${i < state.stars ? "on" : ""}">★</span>`).join("");
  s.setAttribute("aria-label", `Stars: ${state.stars} of 5`);
  const sb = $("#sound");
  sb.textContent = state.sound ? "🔈 On" : "🔇 Off";
  sb.setAttribute("aria-pressed", state.sound);
  sb.title = state.sound ? "Turn sound off" : "Turn sound on";
}

function newRound() {
  const lv = LEVELS[state.level];
  const kind = pick(lv.kinds);
  let answer, kid, text = "", emoji = "", look;
  if (kind === "story") {
    let i;
    do { i = Math.floor(Math.random() * STORIES.length); } while (i === lastStory || STORIES[i][0] === lastAnswer);
    lastStory = i;
    [answer, emoji, text] = STORIES[i];
    kid = pick(KIDS);
    look = kid;
    text = fill(text, kid);
  } else {
    do { answer = pick(IDS); } while (answer === lastAnswer);
  }
  lastAnswer = answer;
  const banned = new Set([answer, ...(kind === "story" ? CLOSE[answer] : [])]);
  const others = shuffle(IDS.filter((f) => !banned.has(f))).slice(0, lv.choices - 1);
  const opts = shuffle([answer, ...others]);
  // find rounds: each face its own kid look; story rounds: all faces are the story kid
  const looks = shuffle(LOOKS);
  round = { kind, answer, kid, text, emoji, opts, looks: opts.map((_, i) => (kind === "story" ? look : looks[i])), done: false, misses: 0 };
  renderRound();
  speakRound();
}

function renderRound() {
  const r = round, f = FEELINGS[r.answer];
  afterEl.textContent = "";
  nextBtn.hidden = true;
  if (r.kind === "story") {
    sceneEl.innerHTML = `<div class="kid" id="kid">${faceSVG("neutral", r.kid, `${r.kid.name}`)}<span class="name">${r.kid.name}</span></div>` +
      `<div class="bubble"><span class="emoji" aria-hidden="true">${r.emoji}</span><span>${r.text}</span></div>`;
    promptEl.innerHTML = `How does <b>${r.kid.name}</b> feel?`;
  } else {
    sceneEl.innerHTML = "";
    promptEl.innerHTML = `Find the <b class="fword" style="--fc:${f.color}">${f.word.toLowerCase()}</b> face!`;
  }
  choicesEl.style.setProperty("--n", r.opts.length);
  choicesEl.innerHTML = r.opts.map((id, i) =>
    `<button type="button" class="choice" data-id="${id}" style="--fc:${FEELINGS[id].color}" aria-label="Face ${i + 1}">${faceSVG(id, r.looks[i])}<span class="cap"></span></button>`
  ).join("");
}

function speakRound() {
  const r = round;
  if (!r) return;
  if (r.done) return say(afterEl.textContent);
  if (r.kind === "story") say(`${r.text} How does ${r.kid.name} feel?`);
  else say(`Find the ${FEELINGS[r.answer].word.toLowerCase()} face!`);
}

choicesEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".choice");
  if (!btn || !round || round.done) return;
  const id = btn.dataset.id, f = FEELINGS[id];
  const cap = btn.querySelector(".cap");
  cap.textContent = f.word;
  btn.setAttribute("aria-label", f.word);
  if (id === round.answer) {
    round.done = true;
    btn.classList.add("right");
    for (const b of choicesEl.querySelectorAll(".choice")) if (b !== btn) b.classList.add("faded");
    yay();
    let line;
    if (round.kind === "story") {
      const kid = round.kid, sub = kid.she ? "She" : "He";
      const kidEl = $("#kid");
      kidEl.innerHTML = `${faceSVG(id, kid, `${kid.name}, ${f.word.toLowerCase()}`)}<span class="name">${kid.name}</span>`;
      kidEl.classList.add("pop");
      line = `Yes! ${kid.name} feels ${f.word.toLowerCase()}. ${sub} can: ${f.tip.charAt(0).toLowerCase() + f.tip.slice(1)}`;
    } else {
      line = `Yes! That's the ${f.word.toLowerCase()} face. ${f.look}`;
    }
    afterEl.textContent = line;
    say(line);
    state.stars++;
    if (state.stars >= 5) {
      if (state.level < LEVELS.length - 1) {
        state.level++;
        afterEl.textContent += " ⭐ Five stars! Next level!";
        setTimeout(() => say("Five stars! On to the next level!"), 3500);
      } else {
        afterEl.textContent += " ⭐ Five more stars! Feelings expert!";
      }
      state.stars = 0;
      celebrate();
    }
    save();
    renderHud();
    nextBtn.hidden = false;
    nextBtn.focus({ preventScroll: true });
  } else {
    round.misses++;
    btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake", "wrong");
    btn.disabled = true;
    hmm();
    const msg = round.kind === "story"
      ? `That's ${f.word.toLowerCase()}. Would ${round.kid.name} feel ${f.word.toLowerCase()}? Try another face.`
      : `That's the ${f.word.toLowerCase()} face. Try again!`;
    afterEl.textContent = msg;
    say(msg);
  }
});

function celebrate() {
  if (reduceMotion) return;
  const box = document.createElement("div");
  box.className = "confetti";
  box.setAttribute("aria-hidden", "true");
  const cols = IDS.map((i) => FEELINGS[i].color);
  for (let i = 0; i < 40; i++) {
    const s = document.createElement("i");
    s.style.left = Math.random() * 100 + "%";
    s.style.background = pick(cols);
    s.style.animationDelay = Math.random() * 0.6 + "s";
    s.style.transform = `rotate(${Math.random() * 360}deg)`;
    box.append(s);
  }
  $("#stage").append(box);
  setTimeout(() => box.remove(), 2600);
}

nextBtn.addEventListener("click", newRound);
$("#hear").addEventListener("click", speakRound);
$("#sound").addEventListener("click", () => {
  state.sound = !state.sound;
  if (!state.sound) try { speechSynthesis.cancel(); } catch {}
  save(); renderHud();
});
$("#reset").addEventListener("click", () => {
  state.level = 0; state.stars = 0; save(); renderHud(); newRound();
});

// ---------- meet ----------
const meetEl = $("#meetgrid"), detailEl = $("#detail");
meetEl.innerHTML = IDS.map((id, i) =>
  `<button type="button" class="tile" data-id="${id}" style="--fc:${FEELINGS[id].color}">${faceSVG(id, LOOKS[i])}<span>${FEELINGS[id].word}</span></button>`
).join("");
meetEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".tile");
  if (!btn) return;
  const id = btn.dataset.id, f = FEELINGS[id], i = IDS.indexOf(id);
  for (const b of meetEl.children) b.classList.toggle("sel", b === btn);
  detailEl.style.setProperty("--fc", f.color);
  detailEl.innerHTML = `<div class="big">${faceSVG(id, LOOKS[i], f.word)}</div>` +
    `<div><h2>${f.word}</h2><p><b>What it looks like:</b> ${f.look}</p><p><b>When I feel ${f.word.toLowerCase()}, I can:</b> ${f.tip}</p>` +
    `<p class="muted">Can you make a ${f.word.toLowerCase()} face?</p></div>`;
  say(`${f.word}. ${f.look} Can you make a ${f.word.toLowerCase()} face?`);
});

// ---------- chart ----------
const chartEl = $("#chart"), toneRow = $("#toneRow");
toneRow.innerHTML =
  `<label class="tone"><input type="radio" name="tone" value="mix"><span class="sw mix" aria-hidden="true"></span><span class="sr">Mixed</span></label>` +
  TONES.map((t, i) => `<label class="tone"><input type="radio" name="tone" value="${i}"><span class="sw" style="background:${t}" aria-hidden="true"></span><span class="sr">Skin tone ${i + 1}</span></label>`).join("");
const titleIn = $("#ctitle"), tipsIn = $("#ctips"), todayIn = $("#ctoday");
titleIn.value = state.title; tipsIn.checked = state.tips; todayIn.checked = state.today;
(toneRow.querySelector(`input[value="${state.tone}"]`) || toneRow.querySelector("input")).checked = true;

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function renderChart() {
  const lookFor = (i) => {
    if (state.tone === "mix") return LOOKS[i];
    const t = Number(state.tone);
    return { tone: t, hair: t >= 3 ? "black" : "dark", style: i % 2 ? "short" : "puffs" };
  };
  chartEl.innerHTML =
    `<h2 class="ctitle">${esc(state.title || "How do I feel?")}</h2>` +
    `<div class="cgrid">${IDS.map((id, i) => {
      const f = FEELINGS[id];
      return `<div class="cell" style="--fc:${f.color}">${faceSVG(id, lookFor(i), f.word)}<div class="ctext"><b>${f.word}</b>${state.tips ? `<small>I can: ${f.tip}</small>` : ""}</div></div>`;
    }).join("")}</div>` +
    (state.today ? `<p class="todayline">Today I feel <span></span></p>` : "") +
    `<p class="cfoot">Feelings Faces · august85.github.io/ship100</p>`;
}
titleIn.addEventListener("input", () => { state.title = titleIn.value; save(); renderChart(); });
tipsIn.addEventListener("change", () => { state.tips = tipsIn.checked; save(); renderChart(); });
todayIn.addEventListener("change", () => { state.today = todayIn.checked; save(); renderChart(); });
toneRow.addEventListener("change", (e) => { state.tone = e.target.value; save(); renderChart(); });
$("#print").addEventListener("click", () => window.print());

// ---------- start ----------
if (state.level >= LEVELS.length) state.level = 0;
renderHud();
newRound();
renderChart();
