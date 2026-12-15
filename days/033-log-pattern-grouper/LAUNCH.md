# LinkedIn post draft (not posted)

Day 33 of 100: Log Pattern Grouper.

During an incident I always end up scrolling thousands of log lines that are 99% the same request with a different id. The one line that matters, the error nobody has seen before, is buried in there.

So today's tool groups them. Paste a log and every line is reduced to its pattern: ids, numbers, UUIDs, IPs, hashes and timestamps are masked, so 93 "GET /api/cart/48213 200 in 35ms" lines become one row with a count.

• A level histogram (click a level to hide it)
• "Stand-out first" sorting: rare errors float up, chatty INFO lines sink
• Paste an older log as a baseline and patterns that weren't there before get a NEW tag
• Stack traces stay attached to the line that threw them
• Reads plain text, syslog, Kubernetes klog, logfmt and JSON lines
• A tiny strip per pattern shows where in the log it shows up, so "started at the end" is visible at a glance

It all runs in your browser. Nothing is uploaded, no sign-up, no tracking.

Reused: no code from earlier days, just the same no-build setup.

Follow along: https://august85.github.io/ship100/
Today's tool: https://august85.github.io/ship100/days/033-log-pattern-grouper/
