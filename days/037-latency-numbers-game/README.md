# Latency Numbers Game

Day 37 of [Ship 100](https://august85.github.io/ship100/). Web app.

**Plan**
1. Main flow: 10 random rounds. Each shows an operation ("Read 4 KB randomly from an SSD"); you drag a log-scale slider to guess how long it takes if 1 ns were 1 second, then see the answer, your score and a one-line why.
2. Data: the classic latency table (Jeff Dean / Peter Norvig, ~2010–2012), 14 entries bundled in `app.js`.
3. Scoring: 100 points for an exact guess, falling linearly to 0 at two orders of magnitude off.
4. End screen: total, best score (localStorage), your bias (too fast / too slow), biggest miss, and the full ladder with your guesses marked.
5. Out of scope: modern/updated hardware numbers, multiplayer, custom number sets.

Live: https://august85.github.io/ship100/days/037-latency-numbers-game/

A quiz on the latency numbers every engineer should know, scaled to human time. An L1 cache hit becomes half a second, RAM becomes 1 min 40 s, a disk seek becomes almost 4 months, and a round trip to Europe becomes nearly 5 years.

## Run it

No build step. From the repo root:

```bash
python3 -m http.server 8100
```

Then open http://localhost:8100/days/037-latency-numbers-game/.

## Data

Classic "Latency numbers every programmer should know" figures, as popularized by Jeff Dean and Peter Norvig. They're from roughly a decade-plus ago; today's SSDs and networks are faster, but the orders of magnitude (and the point) still hold. The game says so on screen.

## Decisions made on the run

- Slider instead of multiple choice: guessing on a log scale is the actual skill being trained, and it makes "off by 10×" feel concrete.
- Kept the original numbers rather than mixing in newer estimates from various sources, so every figure has one well-known origin.
- "Mutex lock/unlock" kept at the classic 25 ns (uncontended) and labelled as such.
- "Zippy" is shown as Snappy, its open-source name.
- Best score is the only thing stored (localStorage, wrapped in try/catch). No network calls at all.

## What's next

- A "2025 hardware" toggle with modern NVMe/network numbers.
- A daily seed so friends get the same 10 questions.
