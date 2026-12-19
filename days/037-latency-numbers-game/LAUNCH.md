# LinkedIn post draft (do not post automatically)

Day 37 of Ship 100: the Latency Numbers Game.

Every engineer has seen the "latency numbers you should know" table. Almost nobody remembers it, because nanoseconds don't feel like anything.

So I stretched time. Pretend 1 nanosecond is 1 second:
- An L1 cache hit takes half a second.
- A trip to main memory takes 1 minute 40 seconds.
- A random 4 KB SSD read takes almost 2 days.
- A spinning disk seek takes nearly 4 months.
- A packet from California to the Netherlands and back takes almost 5 years.

The game gives you 10 of these. You drag a slider to guess, get points for landing within a couple of orders of magnitude, and at the end it tells you whether you think computers are faster or slower than they really are.

Built in a day, plain HTML and JS, no sign-up, nothing tracked. Nothing reused from earlier days this time; the numbers are the classic Jeff Dean / Peter Norvig table.

Play it: https://august85.github.io/ship100/days/037-latency-numbers-game/

What's your score?
