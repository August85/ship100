# Timestamp & ID Decoder

Day 39 of [Ship 100](https://august85.github.io/ship100/). Web app.

**Plan**
1. Main flow: paste one value, the page works out what it is, shows the time inside it in your zone, and labels each piece.
2. Formats: Unix time (s, ms, µs, ns), dates, UUID v1 to v8, ULID, Snowflake IDs (X, Discord, Mastodon), MongoDB ObjectId, JWT.
3. When a number fits several formats, show every plausible reading and let the person pick.
4. Data source: none. It is all arithmetic in the browser.
5. Out of scope: checking JWT signatures, decoding many values at once, custom Snowflake epochs.

Live: https://august85.github.io/ship100/days/039-timestamp-and-id-decoder/

## Run it

No build step. From the repo root:

```bash
python3 -m http.server 8100
```

Then open http://localhost:8100/days/039-timestamp-and-id-decoder/.

Tests for the decoding (Node, no packages needed):

```bash
node --test days/039-timestamp-and-id-decoder/decode.test.mjs
```

The tests use published examples: the UUIDs in RFC 9562, the ULID spec's sample, and the Snowflakes worked through in Discord's developer docs and on Wikipedia.

## Privacy

- A Content-Security-Policy in the page blocks every network request except loading its own files.
- What you paste is never stored and never put in the URL. Only your time zone choice is saved (localStorage).

## Decisions made on the run

- Numbers of 17 to 19 digits are often ambiguous. Readings that land in the future or before a service existed are dropped; the rest are offered as buttons.
- Dates with no zone are read in the zone you picked, and the page says so. That includes date-only values, which JavaScript would treat as UTC. It also flags times that daylight saving skips or repeats.
- Microseconds and nanoseconds are kept (BigInt), not rounded to milliseconds.
- A JWT is only read. The page says the signature isn't checked, and flags `alg: none`, a missing `exp`, and times written in milliseconds.
- ObjectId wasn't in the brief, but it was a few lines and is a common ID with a time inside.
- The sample JWT is made in the browser with a fake signature, so no token sits in the repo.

## How it was checked

The unit tests pass. The local preview server couldn't be started in the unattended run, so the layout and main flow were checked in headless Chrome using a bundled copy of the page, in light and dark, on desktop and at 375px.

## What's next

- Paste a log line and decode every ID in it.
- A custom epoch for in-house Snowflake IDs.
- KSUID and Sonyflake.
