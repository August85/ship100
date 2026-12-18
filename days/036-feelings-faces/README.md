# Feelings Faces

Day 36 of [Ship 100](https://august85.github.io/ship100/). Web app.

**Live:** https://august85.github.io/ship100/days/036-feelings-faces/

## Plan
1. Main flow: a "how does she feel?" game. Level 1 says "find the sad face" with three faces; level 2 tells a one-line story ("Mia's ice cream fell on the ground") and asks how the child feels; level 3 mixes both with four faces. Five stars moves up a level.
2. Data source: none. Eight feelings, eight kids and 18 tiny stories live in `app.js`; every face is drawn as SVG in the browser.
3. Also: a "Meet the feelings" grid (tap to hear what each face looks like and one thing to do about it) and a printable fridge chart.
4. Out of scope: accounts, progress tracking, custom stories, more than eight feelings, photos.
5. Target: ages 3–6; a child who can't read can play alone because everything is spoken.

## What it does
- Eight feelings: happy, sad, angry, scared, surprised, sleepy, silly, shy. Each face is built from the same parts (brows, eyes, mouth, extras like a tear, a sweat drop or Z Z Z), so kids learn to read the eyebrows and mouth, not just a colour.
- Faces come in five skin tones and a couple of hairstyles; the kids in the stories (Mia, Leo, Ava, Sam, Zara, Kai, Lily, Omar) each have their own look, and in a story round all the answer faces are that child.
- In a story round the child's face starts neutral and changes to the right feeling once answered, then the app says one thing they can do ("Stop. Take a big breath. Count to five.").
- A wrong tap shows and says which feeling it was, then that face is set aside. No timer, nothing to lose.
- Feelings that a story could blur together (happy/silly, scared/surprised, shy/scared, shy/sad) are never offered side by side in story rounds.
- Fridge chart: 2×4 grid with the faces, names, optional "I can…" tips and an optional "Today I feel ____" line. Pick mixed skin tones or one tone, edit the title, then print. It fits on one Letter or A4 page; printing from any tab prints the chart.
- Speech uses the browser's built-in voice; chimes are Web Audio. One button turns all sound off.
- Only the level, stars, sound setting and chart options are kept in localStorage. Nothing is sent anywhere.

## Run it
Open `index.html` through any static server, e.g. from the repo root: `python3 -m http.server 8100`, then visit `http://localhost:8100/days/036-feelings-faces/`.

## Decisions made during the unattended build
- Picked "shy" and "silly" over "worried" and "calm" for the last two feelings: both are easy to tell apart in a drawing, and worried looks too much like scared at this size.
- The game prompt says "How does Mia/Leo feel?" with she/he kids rather than always "she", so boys and girls both appear.
- Checked with headless Chrome (desktop, 375px, print-to-PDF) instead of the browser pane, because the local preview server needed an approval that nobody was around to give in this run.
- Icon: SF Symbol `face.smiling` on a yellow-to-orange gradient (`scripts/make-icon.swift`).

## What's next
- A "make a face" builder: pick brows, eyes and mouth, and the app guesses the feeling.
- A mirror mode using the camera (on-device only) to practise making each face.
- More feelings for older kids: worried, proud, frustrated, calm.
