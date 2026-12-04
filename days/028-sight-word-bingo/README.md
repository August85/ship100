# Sight-Word Bingo

Day 28 of [Ship 100](https://august85.github.io/ship100/). Web app.
Live: https://august85.github.io/ship100/days/028-sight-word-bingo/

Printable bingo cards from the pre-K and kindergarten sight-word lists, a different card for each kid, plus a caller screen that speaks each word.

**Plan**
1. Main flow: pick a word list and card size → print one card per kid → open the caller → it shows and speaks each word → type a card number to check a "Bingo!".
2. Data: the Dolch pre-primer (40 words, "Pre-K") and primer (52 words, "Kindergarten") lists, bundled in `app.js`. Or paste your own words. No network calls.
3. Cards come from a seeded shuffle keyed on a 4-digit game code, so the caller can rebuild any card from its number. Nothing is uploaded or stored server-side.
4. Options: 3×3 (little ones), 4×4, or 5×5 with a free star in the middle; 1 or 2 cards per page; A4 or Letter; colorful or plain header.
5. Out of scope: pictures on the cards, calling cards to cut out, multiplayer across devices, languages other than English.

## Run it

Serve the repo root and open the folder (ES modules don't load from `file://`):

```bash
python3 -m http.server 8100   # then http://localhost:8100/days/028-sight-word-bingo/
```

The URL keeps the game settings (`?list=pk&size=3&count=12&game=4821`), so you can print on a laptop and open the
same link on a phone or TV to call the game. Custom word lists stay in that browser's `localStorage`.

## How it's built

- `app.js`: the two Dolch lists; FNV-1a hash + mulberry32 for the seeded shuffle; the sheet builder; the caller
  (Web Speech API `speechSynthesis`, rate 0.8, prefers a local English voice that matches the browser language).
- Each card is built from `game|list|size|card number`. If a card would repeat an earlier card's set of words it
  reshuffles (up to 60 times), so with the built-in lists every card is different.
- Bingo check: rows, columns and both diagonals; the free middle counts as marked.
- `style.css`: each printed page is a `.sheet` with the paper's proportions; each card and each square is a CSS size
  container, so words scale to fit both on screen and on paper (longer words get a smaller font).
- Caller keys: Space or → for the next word, R to say it again.

## Notes and decisions (made during the unattended run)

- "Pre-K" = Dolch pre-primer and "Kindergarten" = Dolch primer, the usual mapping in US classrooms. "I" keeps its capital; every other word is lowercase, the way kids see them in books.
- Default card is 3×3 with 12 cards: small enough for a 3–4-year-old to scan. The caller calls from the whole list, not only words that are on cards, like real bingo.
- The caller deck is a fresh random order each time (not seeded) and is remembered in `localStorage` so a page reload mid-game doesn't lose the called words.
- "Also spell it out" makes the caller say "the… t, h, e… the", which helps the youngest players.
- Checked with Node: syntax, 40 unique 5×5 cards from the 40-word list, the checker rebuilding exactly the printed card 3, bingo detection, and the "list too small" error. The in-app browser preview and a local server were both declined in this unattended run, so the layout was **not** visually checked before shipping; the live site is checked with curl only. Worth a quick look on a phone and a print preview.

## What's next

- Picture hints on the pre-K cards (a small drawing for "red", "blue", "jump").
- First-grade and second-grade Dolch lists, and Fry's first 100.
- A "calling cards" page to print and pull from a hat when there's no screen.
