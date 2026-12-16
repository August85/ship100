# Pattern Train

Day 34 of [Ship 100](https://august85.github.io/ship100/). Web app.

**Live:** https://august85.github.io/ship100/days/034-pattern-train/

## Plan
1. Main flow: a train shows a repeating pattern of shapes with empty cars; the child drags (or taps) the right piece into each empty car, then the train whistles and leaves and a new one arrives.
2. Data source: none. Patterns are generated in the browser from 6 shapes × 6 colors.
3. Difficulty: 7 steps, moving up every 2 finished trains (AB → AB with 3 choices → AAB/ABB → ABC → 2 blanks → gaps in the middle → look-alike pieces).
4. Out of scope: accounts, scores or timers, printable worksheets, custom patterns from a parent.
5. Target: ages 3–6, a child who can't read can play it alone (voice + big pieces).

## What it does
- Drag a piece onto an empty car (forgiving drop zone: nearest empty car at train height), or tap a piece to fill the glowing car. Tapping an empty car selects it. Keyboard: Tab + Enter.
- Wrong pieces shake the car and bounce back; after two misses the right piece wiggles. No losing.
- Speaks the pattern ("red circle, blue square, … what?") and cheers with the browser's built-in speech; tones and the whistle are made with Web Audio. One button turns all sound off.
- Within a pattern, shape and color always change together, so it works for color-blind kids.
- Only the current step and the sound setting are saved (localStorage). Nothing is sent anywhere.

## Run it
Open `index.html` through any static server, e.g. from the repo root: `python3 -m http.server 8100`, then visit `http://localhost:8100/days/034-pattern-train/`.

## Decisions made during the unattended build
- Added a "Start over from step 1" button under "For grown-ups" because the step is remembered between visits.
- "Look-alike" pieces at the last step share a shape with a real piece but differ in color; that step does rely on color.
- Icon: SF Symbol `train.side.front.car` on an orange-red gradient (`scripts/make-icon.swift`).

## What's next
- A parent mode to build a pattern and hand it to the child.
- Growing patterns (1, 2, 3 …) and sound patterns (clap, stomp).
