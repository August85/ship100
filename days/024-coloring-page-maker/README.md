# Coloring Page Maker

Day 24 of [Ship 100](https://august85.github.io/ship100/). Web app.
Live: https://august85.github.io/ship100/days/024-coloring-page-maker/

Pick a theme (animals, vehicles, space, food), pick a picture, and print a line-art coloring page with its word underneath in big letters to color or trace.

**Plan**
1. Main flow: pick a theme → pick a picture → print it (or print the whole theme), word underneath.
2. Data: 24 hand-drawn SVG pictures in `drawings.js` (6 per theme). No network calls, no images to download.
3. Print: a hidden print-only area builds one or two pictures per sheet; `@media print` hides the app. Letter and A4 both fit.
4. Small extras: word as lowercase / Capitalized / UPPERCASE; letters to color (outline), trace (dotted) or solid; optional "Name:" line; tap-to-color on screen with a 12-color palette and "print my colored one"; shareable link like `#space/rocket`.
5. Out of scope: uploading your own pictures, more themes, saving colored pictures between visits.

## Run it

Serve the repo root and open the folder (ES modules don't load from `file://`):

```bash
python3 -m http.server 8100   # then http://localhost:8100/days/024-coloring-page-maker/
```

## How it's built

- `drawings.js`: every picture is a 200×200 SVG made of closed shapes (`.r`, colorable), detail lines (`.d`) and solid black bits (`.k`, eyes and nostrils). Big shapes, thick 3.5px lines, so small hands can stay inside them.
- `app.js`: themes, thumbnails, preview with tap-to-color, options (kept in `localStorage`), and print.
- The word is SVG text, sized to fit; "to color" is a white fill with a black outline, "to trace" is a dotted outline.

## Notes and decisions (made during the unattended run)

- All 24 drawings are original, drawn from simple shapes for this app. No clip art or outside sources.
- Default word style is lowercase outline letters, since that's what most early-reading sheets use; switch to CAT for kids learning capitals first.
- Colors chosen on screen live only for the visit; the regular Print buttons always print blank pages.
- Tap-to-color is mouse/touch only. Everything else (themes, pictures, options, printing, ← → to flip pictures) works from the keyboard.
- Checked in headless Chrome: page renders, no console errors, 375px layout has no sideways scroll, and print-to-PDF gives one or two pictures per sheet with the Name line. The preview pane server was declined during the run, so checks used headless Chrome instead.

## What's next

- More themes (farm, ocean, dinosaurs, shapes), and a "mixed pack" across themes.
- A first-letter tracing row ("c c c") under the word.
