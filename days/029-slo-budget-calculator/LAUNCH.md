# LinkedIn post draft (not posted)

Day 29 of 100: SLO Budget Calculator.

"Three nines" sounds strict until someone asks what it means for this month. 43 minutes. And what should page you before those 43 minutes are gone? That part I always end up re-deriving from the SRE Workbook.

So today's tool does the arithmetic:

• Pick an SLO and a window (7, 28, 30, 90 days or your own) and see the allowed downtime, per day and per window
• The three burn-rate alerts from the SRE Workbook (2% in 1h, 5% in 6h, 10% in 3 days), rescaled to your window, with the error rate that trips each one
• A burn-down chart: how fast each alert's burn rate empties the budget
• "Where are you now?": enter days elapsed and downtime so far, and it tells you if you're on pace and when you'll run out
• A ready-to-paste Prometheus rules file

It warns you when an alert can never fire, like a 14.4× page on a 90% SLO.

Runs in your browser. No sign-up, no tracking. The link keeps your settings, so you can drop it in a design doc.

Reused: no code from earlier days, just the same no-build setup.

Follow along: https://august85.github.io/ship100/
Today's tool: https://august85.github.io/ship100/days/029-slo-budget-calculator/
