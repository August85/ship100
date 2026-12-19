// Latency Numbers Game: Day 37 of Ship 100.
// Plain ES module, no build step. If 1 ns were 1 second, how long would each thing take?

// Classic figures (Jeff Dean / Peter Norvig, circa 2010–2012). Modern hardware differs; the ratios are the point.
const NUMBERS = [
  { op: "L1 cache reference", ns: 0.5, note: "The CPU's closest, tiniest cache. Basically free." },
  { op: "Branch mispredict", ns: 5, note: "The CPU guessed the wrong side of an if and has to throw work away." },
  { op: "L2 cache reference", ns: 7, note: "One step further from the core, still on the chip." },
  { op: "Mutex lock/unlock", ns: 25, note: "Uncontended. Contended locks are far worse." },
  { op: "Main memory reference", ns: 100, note: "A trip to RAM: 200× an L1 hit. This is why cache-friendly code matters." },
  { op: "Compress 1 KB with a fast compressor (Snappy)", ns: 3_000, note: "Cheap enough that compressing before sending over a network usually wins." },
  { op: "Send 1 KB over a 1 Gbps network", ns: 10_000, note: "Just the bits on the wire, not the round trip." },
  { op: "Read 4 KB randomly from an SSD", ns: 150_000, note: "Fast for storage, glacial compared with memory." },
  { op: "Read 1 MB sequentially from memory", ns: 250_000, note: "Streaming through RAM is quick when the prefetcher can help." },
  { op: "Round trip within the same datacenter", ns: 500_000, note: "Half a millisecond. A chatty service making 20 calls pays 10 ms." },
  { op: "Read 1 MB sequentially from an SSD", ns: 1_000_000, note: "About 4× slower than reading the same megabyte from RAM." },
  { op: "Spinning disk seek", ns: 10_000_000, note: "A physical arm moving across a platter. Avoid random reads on HDDs." },
  { op: "Read 1 MB sequentially from a spinning disk", ns: 20_000_000, note: "80× slower than memory for the same megabyte." },
  { op: "Packet round trip California → Netherlands → California", ns: 150_000_000, note: "Speed of light in fibre sets the floor. No code can fix geography." },
];

const ROUNDS = 10;
const MIN_LOG = -1; // 0.1 s
const MAX_LOG = 9;  // ~31.7 years
const BEST_KEY = "ship100-latency-best";

const $ = (s) => document.querySelector(s);
const app = $("#app");

// ---------- formatting ----------
const MIN = 60, HOUR = 3600, DAY = 86400, MONTH = 30.44 * DAY, YEAR = 365.25 * DAY;

function num(n) {
  if (n >= 100) return Math.round(n).toLocaleString("en-US");
  return String(Math.round(n * 10) / 10);
}
function unit(n, word) { return `${num(n)} ${word}${num(n) === "1" ? "" : "s"}`; }

function human(sec) {
  if (sec < MIN) return unit(sec, "second");
  if (sec < HOUR) {
    const m = Math.floor(sec / MIN), s = Math.round(sec - m * MIN);
    return sec < 10 * MIN && s ? `${m} min ${s} s` : unit(sec / MIN, "minute");
  }
  if (sec < DAY) return unit(sec / HOUR, "hour");
  if (sec < MONTH) return unit(sec / DAY, "day");
  if (sec < YEAR) return unit(sec / MONTH, "month");
  return unit(sec / YEAR, "year");
}

function real(ns) {
  if (ns < 1_000) return `${num(ns)} ns`;
  if (ns < 1_000_000) return `${num(ns / 1_000)} µs`;
  if (ns < 1_000_000_000) return `${num(ns / 1_000_000)} ms`;
  return `${num(ns / 1e9)} s`;
}

function verdict(d) {
  const a = Math.abs(d);
  if (a < 0.15) return { label: "Spot on", cls: "ok" };
  if (a < 0.5) return { label: "Close", cls: "ok" };
  if (a < 1) return { label: "Same ballpark", cls: "meh" };
  const x = Math.round(10 ** a);
  return { label: `Off by ${x.toLocaleString("en-US")}×`, cls: "bad" };
}
const points = (d) => Math.round(100 * Math.max(0, 1 - Math.abs(d) / 2));
const pct = (l) => Math.min(100, Math.max(0, ((l - MIN_LOG) / (MAX_LOG - MIN_LOG)) * 100));

// ---------- storage ----------
function loadBest() { try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; } }
function saveBest(v) { try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* private mode */ } }

// ---------- game state ----------
let deck = [], idx = 0, results = [];

function shuffle(a) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

function start() {
  deck = shuffle(NUMBERS).slice(0, ROUNDS);
  idx = 0; results = [];
  renderRound();
}

// ---------- views ----------
function intro() {
  const best = loadBest();
  app.innerHTML = `
    <div class="intro">
      <p class="big">Computers are fast. Too fast to feel.</p>
      <p>So stretch time: <strong>pretend 1 nanosecond is 1 second.</strong> An L1 cache hit is now half a second.
      How long would a trip to RAM take? An SSD read? A packet across the Atlantic?</p>
      <p class="muted">${ROUNDS} rounds. Drag the slider to your guess. Points for landing within a couple of orders of magnitude.</p>
      ${best ? `<p class="muted">Your best: <strong>${best}</strong> / ${ROUNDS * 100}</p>` : ""}
      <div class="row"><button class="primary" id="go">Start the game</button>
      <button id="ladder-btn">Just show me the numbers</button></div>
    </div>`;
  $("#go").addEventListener("click", start);
  $("#ladder-btn").addEventListener("click", () => renderLadder(null));
}

function tickMarks() {
  const ticks = [[1, "1 s"], [MIN, "1 min"], [HOUR, "1 hr"], [DAY, "1 day"], [MONTH, "1 mo"], [YEAR, "1 yr"], [10 * YEAR, "10 yr"]];
  return ticks.map(([s, l]) => `<span class="tick" style="left:${pct(Math.log10(s))}%">${l}</span>`).join("");
}

function renderRound() {
  const item = deck[idx];
  const total = results.reduce((s, r) => s + r.pts, 0);
  app.innerHTML = `
    <div class="meta"><span>Round ${idx + 1} / ${ROUNDS}</span><span>Score ${total}</span></div>
    <div class="progress" aria-hidden="true"><i style="width:${(idx / ROUNDS) * 100}%"></i></div>
    <p class="ask">If 1 ns were 1 second, how long would this take?</p>
    <h2 class="op">${item.op}</h2>
    <div class="guess" id="guess" aria-hidden="true">—</div>
    <label class="slider">
      <span class="sr">Your guess, on a log scale from a tenth of a second to 30 years</span>
      <input type="range" id="slider" min="${MIN_LOG}" max="${MAX_LOG}" step="0.01" value="${(MIN_LOG + MAX_LOG) / 2}">
    </label>
    <div class="ticks" aria-hidden="true">${tickMarks()}</div>
    <div class="row"><button class="primary" id="lock">Lock it in</button></div>
    <div id="reveal" aria-live="polite"></div>`;
  const slider = $("#slider"), out = $("#guess");
  const show = () => {
    const t = human(10 ** Number(slider.value));
    out.textContent = t;
    slider.setAttribute("aria-valuetext", t);
  };
  slider.addEventListener("input", show);
  show();
  slider.focus();
  $("#lock").addEventListener("click", () => lockIn(Number(slider.value)));
  slider.addEventListener("keydown", (e) => { if (e.key === "Enter") lockIn(Number(slider.value)); });
}

function lockIn(guessLog) {
  if ($("#lock").disabled) return;
  const item = deck[idx];
  const actualLog = Math.log10(item.ns);
  const d = guessLog - actualLog;
  const pts = points(d);
  const v = verdict(d);
  results.push({ item, guessLog, actualLog, pts });
  $("#lock").disabled = true;
  $("#slider").disabled = true;
  $(".ticks").insertAdjacentHTML("beforeend", `<span class="mark actual" style="left:${pct(actualLog)}%" title="Actual"></span>`);

  const last = idx === ROUNDS - 1;
  $("#reveal").innerHTML = `
    <div class="answer ${v.cls}">
      <div class="verdict"><strong>${v.label}</strong> <span>+${pts}</span></div>
      <p class="real">${human(item.ns)} <span class="muted">· really ${real(item.ns)}</span></p>
      <p class="muted">You guessed ${human(10 ** guessLog)}${Math.abs(d) < 0.15 ? "." : d > 0 ? ", too slow." : ", too fast."}</p>
      <p>${item.note}</p>
      <button class="primary" id="next">${last ? "See results" : "Next"}</button>
    </div>`;
  const next = $("#next");
  next.focus();
  next.addEventListener("click", () => { idx++; last ? renderEnd() : renderRound(); });
}

function renderEnd() {
  const total = results.reduce((s, r) => s + r.pts, 0);
  const best = loadBest();
  const isBest = total > best;
  if (isBest) saveBest(total);
  const miss = (r) => Math.abs(r.guessLog - r.actualLog);
  const worst = results.slice().sort((a, b) => miss(b) - miss(a))[0];
  const slow = results.filter((r) => r.guessLog > r.actualLog).length;
  const lean = slow > ROUNDS / 2 ? "You tend to think things are slower than they are."
    : slow < ROUNDS / 2 ? "You tend to think things are faster than they are."
    : "No consistent bias: half too fast, half too slow.";
  const share = `Latency Numbers Game: ${total}/${ROUNDS * 100}. If 1 ns were 1 s, a disk seek would take ${human(10_000_000)}. ${location.href}`;
  app.innerHTML = `
    <div class="end">
      <p class="muted">Final score</p>
      <p class="score">${total}<span> / ${ROUNDS * 100}</span></p>
      ${isBest && best ? `<p class="ok-text">New best (was ${best}).</p>` : best && !isBest ? `<p class="muted">Best: ${best}</p>` : ""}
      <p>${lean} Biggest miss: <strong>${worst.item.op}</strong> (${verdict(worst.guessLog - worst.actualLog).label.toLowerCase()}).</p>
      <div class="row"><button class="primary" id="again">Play again</button><button id="copy">Copy score</button></div>
      <p class="muted small" id="copied" aria-live="polite"></p>
    </div>
    <div id="ladder-slot"></div>`;
  $("#again").addEventListener("click", start);
  $("#copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(share); $("#copied").textContent = "Copied."; }
    catch { $("#copied").textContent = share; }
  });
  $("#again").focus();
  renderLadder(results, $("#ladder-slot"));
}

function renderLadder(res, slot) {
  const guesses = new Map((res || []).map((r) => [r.item.op, r.guessLog]));
  const rows = NUMBERS.map((n) => {
    const g = guesses.get(n.op);
    return `<li>
      <div class="lrow"><span class="lop">${n.op}</span><span class="lval">${human(n.ns)} <span class="muted">· ${real(n.ns)}</span></span></div>
      <div class="track"><i class="bar" style="width:${pct(Math.log10(n.ns))}%"></i>${g !== undefined ? `<b class="gmark" style="left:${pct(g)}%" title="Your guess: ${human(10 ** g)}"></b>` : ""}</div>
    </li>`;
  }).join("");
  const html = `
    <h2 class="lh">The whole ladder</h2>
    <p class="muted small">Log scale, 1 ns = 1 s. ${res ? "Dark ticks are your guesses." : ""} Classic figures from Jeff Dean and Peter Norvig; today's hardware differs, but the ratios still hold.</p>
    <ol class="ladder">${rows}</ol>
    ${res ? "" : `<div class="row"><button class="primary" id="go2">Now play the game</button></div>`}`;
  if (slot) { slot.innerHTML = html; return; }
  app.innerHTML = html;
  $("#go2").addEventListener("click", start);
  $("#go2").focus();
}

intro();
