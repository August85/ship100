# Log Pattern Grouper

Day 33 of [Ship 100](https://august85.github.io/ship100/). Web app.
Live: https://august85.github.io/ship100/days/033-log-pattern-grouper/

Paste raw logs. Lines are grouped by pattern (IDs and numbers masked) with counts and a level histogram, so the one new error stands out.

**Plan**
1. Main flow: paste a log (or open/drop a file) → see patterns with counts, a level histogram, and the stand-out pattern at the top → expand one for example lines.
2. Data: whatever you paste. No network calls; the last input is kept in `localStorage` only. The sample is a generated, made-up checkout-service log.
3. Core (`group.js`): parse timestamp + level per line (plain text, syslog, klog, logfmt, JSON lines), join stack-trace lines to their entry, mask variable parts, group by level + masked text.
4. Optional baseline: paste an older log and patterns not in it are tagged **new** and ranked first.
5. Out of scope: clustering of near-identical patterns (Drain-style), time-bucketed charts, multi-file merge, "gone since baseline" list.

## Run it

```bash
python3 -m http.server 8100   # from the repo root, then http://localhost:8100/days/033-log-pattern-grouper/
node test.mjs                 # parsing, masking, grouping; `node test.mjs show` prints the sample's groups
```

## How it decides what stands out
Score = level weight (FATAL 6, ERROR 5, WARN 3, INFO 1, DEBUG 0.6) ÷ √count, ×8 if the pattern is new vs the baseline, ×2 for an error seen once or twice. Other sorts: most frequent, first seen, newest first.

Masked tokens: ISO timestamps and times, URLs, emails, UUIDs, IPv4/IPv6 (with port), `0x…` and long hex hashes, double-quoted strings, id-like tokens (`req-8f3a2c`, `user_48213`, `checkout-7d9f8c-x2k`), and numbers (units kept: `35ms` → `<n>ms`).

## Decisions made during the build
- Level and timestamp are stripped from the pattern and shown as a badge; level is part of the group key, so the same text at WARN and ERROR stays separate.
- Level words are only trusted when uppercase, bracketed, or in a `level=` field, so "0 errors" doesn't become an ERROR line. Lines with `SomethingException:` / `Error:` / `panic:` and no level count as ERROR.
- Indented lines, `at …` frames, `Caused by:` and `Traceback` join the entry above, so a stack trace is one occurrence, not twenty.
- Only comma-separated runs of the same mask collapse (`ids <n>…`); space-separated numbers stay, since `200 in 35ms` is meaningful structure.
- Short letter+digit words (`http2`, `utf8`, `v2`) are left alone; ids need a `-`/`_` or 12+ characters.
- Large inputs (>1.5 MB) aren't saved to `localStorage`. 50,000 lines group in under 100 ms in Node.
- Checked on the live page after shipping (the automated run wasn't allowed to start a local preview server): sample flow, level filter, 375px dark mode, no console errors, no horizontal scroll. Logic is covered by `node test.mjs`.
- Changing a filter or sort re-renders the list, which closes any expanded pattern. Fine for now.

## What's next
- Merge patterns that differ by one word (Drain-style token tree), with a similarity slider.
- "Gone since baseline" list and a per-minute timeline when timestamps parse.
- Custom mask rules (regex → token) saved locally.
