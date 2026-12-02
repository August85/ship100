# Counting Cards Printer

Day 26 of [Ship 100](https://august85.github.io/ship100/). Web app.
Live: https://august85.github.io/ship100/days/026-counting-cards-printer/

Printable flashcards 1–20: a group of pictures to count, the numeral, and the word in English and Hindi.

**Plan**
1. Main flow: pick a range (1–20) → pick pictures → print → cut along the dashed lines.
2. Data: numbers 1–20 in English, Hindi (Devanagari) and Roman-letter Hindi, bundled in `app.js`. Six original SVG pictures (stars, apples, balls, flowers, fish, ducks). No network calls.
3. Pictures sit in rows of five with an extra gap after ten, so kids can count in fives and tens (ten-frame style).
4. Options: 1, 2, 4 or 6 cards per page; A4 or Letter; toggle numeral, English, Hindi, Roman Hindi, Hindi numerals (१ २ ३); outline pictures to color in.
5. Out of scope: numbers past 20, other languages, audio, double-sided (quiz) cards.

## Run it

Serve the repo root and open the folder (ES modules don't load from `file://`):

```bash
python3 -m http.server 8100   # then http://localhost:8100/days/026-counting-cards-printer/
```

Settings are remembered in `localStorage`. You can also link straight to a set, e.g.
`?from=11&to=20&per=2&pic=star&outline=1&showDeva=1`.

## How it's built

- `app.js`: the number words, the six SVG pictures (100×100 viewBox, one fill swapped for white in outline mode), and the sheet builder.
- `style.css`: each printed page is a `.sheet` with the paper's proportions; each card is a CSS size container so the pictures and text scale the same on screen and on paper. `@page` size is switched between A4 and Letter.
- 2-per-page cards are landscape: pictures on the left, words on the right.

## Notes and decisions (made during the unattended run)

- Hindi spellings: पाँच (paanch) with chandrabindu, छह (chhah) rather than छः. Roman Hindi uses common, simple spellings (teen, chaar, athaarah), not formal transliteration.
- Paper defaults to Letter for US/Canada/Mexico/Philippines browser locales, A4 elsewhere.
- In partial rows the pictures stay left-aligned under the row above, so 7 reads as "five and two more".
- Checked with headless Chrome: desktop, 375px (in an iframe, since headless Chrome won't go below 500px), 2-per-page with outlines, and a printed A4 PDF (10 cards → 3 pages). The in-app browser preview was declined in this unattended run, so the live site is checked with curl only.

## What's next

- Quiz cards: pictures on the front, numeral on the back, for double-sided printing.
- More languages (Marathi, Tamil, Spanish) and numbers to 50 or 100.
