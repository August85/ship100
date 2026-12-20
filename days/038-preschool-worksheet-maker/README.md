# Preschool Worksheet Maker

Day 38 of [Ship 100](https://august85.github.io/ship100/). Web app.

**Plan**
1. Main flow: pick a worksheet (Tracing, Matching, Bigger, Count & color, or Mix), pick ages 3–4 or 5–6, press New sheet until you like it, press Print.
2. Data: none fetched. Every sheet is an SVG drawn in the browser from a random seed; 12 outline pictures (star, heart, apple, fish, house, sun, flower, balloon, tree, ball, moon, cup) are hand-written SVG paths in `app.js`.
3. Same link, same sheet: the seed, type and level live in the URL hash, so a sheet can be re-printed or shared.
4. Print-ready: Letter or A4, 1, 3 or 5 sheets at once, black outlines only (cheap on ink, all colorable).
5. Out of scope: letters/handwriting practice, custom pictures, answer keys, PDF export (the browser's "Save as PDF" covers it).

Live: https://august85.github.io/ship100/days/038-preschool-worksheet-maker/

## What's on each sheet

| Worksheet | Ages 3–4 | Ages 5–6 |
|---|---|---|
| Tracing | 5 rows: straight line, big waves, big zigzag, arches, steps | 6 rows: small waves, tight zigzags, cursive loops, steps, mountains, arches |
| Matching | "Find the twin": 4 pictures, draw a line to the same picture | "Match the numbers": 5 numbers (1–10) to groups of that many |
| Bigger | 5 rows of 2, circle the bigger one | 6 rows of 3, circle the biggest one |
| Count & color | 5 rows of 1–5 pictures, color the right number out of 1–5 | 5 rows of 1–10 pictures, pick from 4 numbers |

Every sheet has a name line (or prints the name you typed), a big title, a one-line instruction a grown-up can read out, and three stars to color in when it's done. Numbers are drawn as outlines so they can be colored too.

## Run it

No build step. From the repo root:

```bash
python3 -m http.server 8100
```

Then open http://localhost:8100/days/038-preschool-worksheet-maker/. Keyboard: `N` for a new sheet, `P` to print.

## Privacy

No sign-up, no tracking. The child's name field is optional, never goes in the URL, and is only remembered in this browser's `localStorage` along with the other settings.

## Decisions made on the run

- Drew my own outline pictures in SVG instead of using emoji: emoji print in color, look different on every device, and can't be colored in.
- Font: [Andika](https://software.sil.org/andika/) (SIL, made for early readers: single-story "a", clear "1" vs "l"), loaded from jsDelivr via `@fontsource/andika@5.3.1`. Falls back to Comic Sans / Chalkboard if offline.
- The SVG's height is set to the printable area of Letter or A4 at 0.4" margins so each sheet lands on exactly one page.
- In matching sheets the right column is shuffled so no item sits directly across from its twin.
- In counting sheets every row has a different answer.
- Tested in the browser at desktop and 375px widths, light and dark mode (the sheet itself always stays white paper). The print dialog itself wasn't exercised in the automated run; the print CSS hides everything except the sheets and puts one per page.

## What's next

- Letter and number tracing (dotted A–Z, 0–9) in the same style.
- "Odd one out" and simple mazes.
- An optional answer key page for the 5–6 sheets.
