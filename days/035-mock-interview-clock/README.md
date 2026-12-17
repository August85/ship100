# Mock Interview Clock

Day 35 of [Ship 100](https://august85.github.io/ship100/). Web app.
Live: https://august85.github.io/ship100/days/035-mock-interview-clock/

**Plan**
1. Main flow: pick a length (30/45/60 min) → start → the clock runs Clarify, Approach, Code and Test one at a time, with a checklist and spoken nudges → finish → score yourself on 4 points → saved to history.
2. Data: a bundled list of 25 classic practice problems, in our own words, tagged easy/medium/hard. You can also paste your own.
3. Voice: the browser's built-in `speechSynthesis`; chimes made with Web Audio. No network calls.
4. Storage: settings and the last 50 rounds in `localStorage`, nothing leaves the browser.
5. Out of scope: a code editor, an AI interviewer, accounts or syncing.

## What it does

A coding-interview timer that walks you through clarify, approach, code and test, with spoken nudges and a self-score at the end.

- **Four phases, one clock.** The default split is 11% / 22% / 49% / 18% of the total (5 / 10 / 22 / 8 min for 45 min). Each phase's minutes can be changed.
- **You move on, not the clock.** When a phase runs out, the clock turns red and counts up (`+01:12`), so you can see how far over you went. Press *Next* when you're ready.
- **Spoken nudges:** what to do at the start of each phase, halfway through longer phases, one minute left, time up, every 2 minutes over, and 5 minutes left in the whole interview.
- **A checklist for each phase**, e.g. "Say the brute-force idea out loud, with its cost".
- **Self-score:** planned vs. actual time for each phase, then 1–4 on communication, problem solving, code and testing, plus a note on what to do better next time.
- Keys: `Space` pause/resume, `N` next phase, `Esc` end.

## Run it

Open `index.html` from any static server, e.g. from the repo root:

```bash
python3 -m http.server 8100
```

Then go to http://localhost:8100/days/035-mock-interview-clock/.

## Decisions made during the build

- The clock doesn't move to the next phase by itself. Real interviewers don't cut you off, and seeing how long you went over is the useful part.
- Time is measured from `Date.now()` rather than by counting ticks, so it stays accurate when the tab is in the background or the laptop is busy.
- Space always pauses while the interview is running, even when a button has focus. Otherwise pressing Space on the focused *Next* button would skip a phase.
- No item notes were given, so the scope (4 fixed phases, 4-point rubric, bundled problems) is my call.

## What's next

- Show progress across rounds (average score and how often each phase goes over).
- Presets for system design and behavioural rounds, with their own phases.
- An optional "interviewer" voice that asks one follow-up question in the Test phase.
