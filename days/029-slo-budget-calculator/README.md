# SLO Budget Calculator

Day 29 of [Ship 100](https://august85.github.io/ship100/). Web app.
Live: https://august85.github.io/ship100/days/029-slo-budget-calculator/

Pick an SLO and a window and see the downtime you're allowed, plus the burn-rate alert thresholds to set, with a picture of the budget.

**Plan**
1. Main flow: pick an SLO (chips or custom) and a window → allowed downtime, per-day budget, the three burn-rate alerts and a burn-down chart.
2. Data: none. Pure math in the browser (`slo.js`); the view is kept in the URL hash so a link reproduces it.
3. Alerts follow the Google SRE Workbook's multiwindow, multi-burn-rate policy (2% in 1h, 5% in 6h → page; 10% in 3d → ticket), rescaled to the chosen window, with a copyable Prometheus rules file.
4. Extra: "Where are you now?" takes days elapsed and downtime so far and shows your pace, when the budget runs out, and how much a day you can still afford.
5. Out of scope: latency SLOs, multiple SLOs at once, pulling live numbers from Prometheus/Datadog, Sloth/OpenSLO output.

## Run it

Serve the repo root and open the folder:

```bash
python3 -m http.server 8100   # then http://localhost:8100/days/029-slo-budget-calculator/
```

Tests: `node test.mjs`. `node test.mjs yaml` prints the Prometheus rules for 99.9% over 30 days.

## How the numbers work
- Error budget = 1 − SLO. Allowed downtime = budget × window (time at a 100% error rate).
- Burn rate for an alert = (share of budget spent) × (window hours) ÷ (alert window hours). For 30 days that gives the familiar 14.4×, 6× and 1×.
- Alert threshold = burn rate × error budget (e.g. 14.4 × 0.1% = 1.44% errors over the last hour *and* the last 5 minutes).
- "Fires in a full outage after" = long window × threshold. "Budget gone in" = window ÷ burn rate.

## Decisions made during the build
- A year is 365.25 days, a quarter a quarter of that, a month 30 days. 99.9% per year comes out as 8h 45m 58s.
- Policy budget shares stay fixed when the window changes, so burn rates rescale (28 days → 13.44×). The rule is skipped when its long window is longer than the SLO window (the 3-day ticket on a 1- or 2-day SLO), and marked "never fires" when the threshold would need more than 100% errors (e.g. the 14.4× page at a 90% SLO).
- The Prometheus file uses plain `rate()` ratios rather than recording rules so it pastes and works on its own. Selectors and service name are editable and kept in `localStorage` (try/catch). The YAML was checked with a YAML parser; it wasn't loaded into a real Prometheus.
- The local preview server was declined during the automated run, so checks used headless Chrome on the file: desktop, a true 375px iframe (no horizontal overflow), dark mode, and the 90% / 2-day edge case. No console errors.

## What's next
- Latency SLOs (percent of requests under X ms).
- Export as Sloth or OpenSLO specs.
- Show the budget as a calendar heatmap when you paste in daily incidents.
