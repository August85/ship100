# Cron Explainer

Day 23 of [Ship 100](https://august85.github.io/ship100/). Web app.
Live: https://august85.github.io/ship100/days/023-cron-explainer/

Type a cron expression and see it in plain English, plus the next 10 runs in your time zone and in UTC.

**Plan**
1. Main flow: type or paste a cron line → plain-English sentence updates as you type → next 10 runs, shown in your time zone and in UTC.
2. Data: none. All parsing and date maths run in the browser with `Intl`; no network calls.
3. Logic: `engine.js` (parser, describer, DST-aware next-run finder), tested by `engine.test.mjs`.
4. Small extras: per-field breakdown, warnings for schedules that never run or use the day-of-month OR day-of-week rule, schedule time zone picker (UTC / mine / any IANA zone), shareable link, cheat sheet.
5. Out of scope: Quartz/Spring cron (seconds, years, `L`, `W`, `#`), `@reboot`, writing cron from English.

## Run it

Serve the repo root and open the folder (ES modules don't load from `file://`):

```bash
python3 -m http.server 8100   # then http://localhost:8100/days/023-cron-explainer/
node days/023-cron-explainer/engine.test.mjs
```

## How it works

- Standard 5-field cron (Vixie/cronie, GitHub Actions, Kubernetes CronJob): `*`, values, ranges, lists, `*/n`, `a-b/n`, `a/n`, month and weekday names, `7` = Sunday, and `@hourly`/`@daily`/`@weekly`/`@monthly`/`@yearly`.
- When both day of month and day of week are restricted, a day matches if **either** matches, like real cron. The page warns about it.
- Next runs: walks calendar days in the schedule's time zone (up to 5 years ahead), then turns each matching wall-clock time into an instant. Times that don't exist because of a DST jump are skipped and called out. Repeated times (DST fall-back) run once, at the first occurrence.
- The link (`#cron=…&tz=…`) holds the expression and zone, so you can share it. The last expression is also kept in `localStorage`.

## Decisions made during the build

- The schedule's time zone defaults to **UTC**, because that's what GitHub Actions and most hosted schedulers use. Each run is still shown in both your zone and UTC.
- A 6- or 7-field expression gets a clear "this looks like Quartz" message instead of a guess.
- The browser preview server wasn't available during the automated run, so the page was checked with headless Chrome: desktop at 1280px and phone at 375px (in an iframe, because headless Chrome on macOS has a minimum window width), with no console errors.

## What's next

- Optional Quartz mode (seconds, `L`, `W`, `#`).
- "Write it for me": pick days and times and get the cron line back.
- Highlight the part of the sentence that belongs to the field under the cursor.
