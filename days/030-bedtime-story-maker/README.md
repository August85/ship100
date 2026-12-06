# Bedtime Story Maker

Day 30 of [Ship 100](https://august85.github.io/ship100/). Web app.
Live: https://august85.github.io/ship100/days/030-bedtime-story-maker/

Pick an animal, a place, a feeling and a lesson to get a 3-minute bedtime story, read aloud with a sleep timer. Works offline from story templates.

**Plan**
1. Main flow: tap an animal, a place, a feeling and a lesson → "Make my story" → a story appears on a dark, night-time page → "Read aloud" reads it one sentence at a time, highlighting each one → the sleep timer fades the voice out and says goodnight.
2. Data: hand-written templates in `story.js` (8 animals, 6 places, 7 feelings, 7 lessons = 2,352 combinations, each with a few seeded variations). No network calls, no AI, no key.
3. Read-aloud: the browser's own speech voices (Web Speech API). Nothing is recorded or uploaded.
4. Sleep timer (5–30 min) with "keep telling stories": when a story ends and time is left, the next one starts with the next lesson.
5. Out of scope: AI-written stories, pictures, background music, languages other than English.

## Run it

Serve the repo root and open the folder (ES modules don't load from `file://`):

```bash
python3 -m http.server 8100   # then http://localhost:8100/days/030-bedtime-story-maker/
```

The URL keeps the picks and the story number (`?a=fox&p=beach&f=worried&l=kind&s=4821`), so a link always opens the same story.

## How it's built

- `story.js`: the word lists and templates, a mulberry32 seeded random generator, and `makeStory()`. A story is an
  opening (3 variants) → the feeling → the lesson scene with a friend animal (picked by the seed) → the feeling
  settling → wind-down: back to bed, a breathing exercise (2 variants), counting 3–5 fireflies/waves/stars, goodnight.
  Stories are 312–388 words, about 3 minutes at the "Gentle" speed with pauses.
- `app.js`: the picker, rendering each sentence as a tappable span (tap to start reading from there), speech one
  sentence per utterance (works around Chrome cutting off long utterances), the sleep timer and the dim screen.
- Pause is cancel-and-resume-at-the-sentence rather than `speechSynthesis.pause()`, which is unreliable on Chrome and iOS.
- Keys: Space plays/pauses (when not on a control); Enter or Esc closes the dim screen.

## Notes and decisions (made during the unattended run)

- Animals have fixed he/she pronouns, like most picture books; the story uses names a lot so it reads aloud clearly.
- The optional "Who's listening?" name is only used in the final "goodnight", is kept in `localStorage` on that device, and is **not** put in the shareable link.
- The sleep timer starts when you press Read aloud (default 10 min). In the last 45 seconds each sentence is quieter; when time is up, the current sentence finishes and the screen goes dark with "Goodnight."
- Feelings include "Too excited" and "Happy", not just hard feelings, so it works on good nights too.
- The story page is always dark (deep navy, warm serif text), even in light mode, because it's used at bedtime.
- Checked with Node: syntax, every one of the 2,352 combinations × 5 seeds fills all tokens, word counts, and that every element id the script uses exists in the page. The in-app browser preview was declined in this unattended run, so the layout and the voice were **not** checked in a browser before shipping; the live site is checked with curl only. Worth a quick try on a phone at bedtime.

## What's next

- A few more scenes per lesson so repeat stories feel fresh.
- Optional soft background sound (rain, waves) with Web Audio.
- Hindi and Spanish templates.
