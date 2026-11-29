# LinkedIn post draft (not posted)

Day 23 of 100: Cron Explainer.

I've written `0 9 * * 1-5` hundreds of times and I still double-check it every time. Then there's the bigger question: 9am where? My laptop's time, or the server's, which is usually UTC?

So today's tool does one thing well. Type a cron expression and you get:

• A plain-English sentence ("Every 15 minutes, between 09:00 and 17:59, on weekdays") that updates as you type
• The next 10 runs, side by side in your time zone and in UTC
• A time zone picker for the schedule itself (UTC like GitHub Actions, your zone, or any other zone)
• Warnings for the classic traps: Feb 30 never runs, and setting both day of month and weekday means either one, not both
• A note when a run falls in a daylight-saving gap and gets skipped

It runs entirely in your browser: no sign-up, no tracking, and a link you can drop into a PR review.

Reused: nothing this time. It's a new parser and scheduler, in the same no-build-step style as the other Ship 100 web apps.

Follow along: https://august85.github.io/ship100/
Today's app: https://august85.github.io/ship100/days/023-cron-explainer/
