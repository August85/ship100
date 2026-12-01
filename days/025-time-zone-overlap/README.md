# Time Zone Overlap

Day 25 of [Ship 100](https://august85.github.io/ship100/). Web app.
Live: https://august85.github.io/ship100/days/025-time-zone-overlap/

Pick your team's cities (say Bay Area, Bengaluru, London) and see shared working hours as a grid, with a "let's meet at" line to copy.

**Plan**
1. Main flow: add cities → see a 24-hour grid, one row per city, coloured by working / early-late / asleep → click a column (or a "Best" chip) → copy the "Let's meet…" line.
2. Data: ~110 bundled cities mapped to IANA zones (`cities.js`), plus any IANA zone the browser knows. All time math uses the browser's `Intl` API, so DST is handled for whichever day you pick.
3. Ranking: each slot is scored by how far outside each person's working hours it falls, squared, so the tool spreads the pain (two people at 7 AM and 8 PM beats one person at 3 AM). Weekends count as off.
4. Small extras: per-city working hours, "Make base" to switch which city the columns follow, meeting length (30/45/60/90 min), any date, a share link that restores the whole setup.
5. Out of scope: calendars, holidays, Friday–Saturday weekends, more than 8 cities.

## Run it

Serve the repo root and open the folder (ES modules don't load from `file://`):

```bash
python3 -m http.server 8100   # then http://localhost:8100/days/025-time-zone-overlap/
```

Share links look like `#c=Bay Area|America/Los_Angeles|9|18;London|Europe/London|9|18&dur=60&date=2026-12-01&t=480`.
Your cities and meeting length are remembered in `localStorage` on your device. Nothing is sent anywhere.

## Decisions made during the unattended build
- Default team is Bay Area, Bengaluru and London, 9 AM–6 PM each, as in the idea's summary.
- "Early / late" = within 2 hours of the workday, "very early / late" = within 4 hours, anything else is "middle of the night".
- The grid is hourly in the base city; meeting starts can be on the half hour, and half- or quarter-hour zones (India, Nepal) show their real local minutes.
- Weekends are Saturday and Sunday everywhere. Regions with a Friday–Saturday weekend aren't handled yet.
- Checked in headless Chrome (desktop, 375px, dark mode) because the in-app browser preview wasn't available in this run.

## What's next
- Public holidays per country (would need a free holiday API or a bundled list).
- Per-city weekend days.
- An `.ics` download for the chosen slot.
