# Standup Timer

Day 31 of [Ship 100](https://august85.github.io/ship100/). iPhone app (SwiftUI, iOS 17+).

**Live page:** https://august85.github.io/ship100/days/031-standup-timer/

## Plan (as built)
- **Main flow:** list your team → untick who's out → Shuffle & start → each person gets a countdown ring, a haptic at 0:15 left and at 0:00, tap Next → recap with times and the parking lot.
- **Data:** none fetched. Team, turn length, parking lot and yesterday's first speaker are kept in `UserDefaults` on the phone.
- **Parking lot:** park a topic mid-standup (records who raised it, timer keeps running); tick off later; open ones carry over.
- **Out of scope:** sounds, Apple Watch, Live Activity / lock screen timer, syncing a team between phones, per-person turn lengths, iPad layout.

## What's in it
- Home: team list (tap to mark out today, swipe to delete, Edit to reorder), turn length 1:00 / 1:30 / 2:00 / 3:00, parking lot link, and a "Shuffle & start · N people" button.
- Run screen: speaker name and countdown inside a ring that empties as time runs. Green while talking, orange "Wrap it up" in the last 15 s, red "+0:08 Over time" after. The background flashes with each cue.
- Haptics: `.warning` notification at 15 s left, `.error` at time up, a light tap on Next.
- Controls: Next (or Finish), pause/resume, "not ready, go later" (moves them to the back, keeps their time), ✕ to end early (recap or discard), and the car button to park a topic.
- Recap: total meeting time (pauses excluded), a bar per person with the limit marked, who ran over, the parking lot with checkboxes, and a Share button with a plain-text summary.
- Screen stays awake during a standup. Light and dark mode. VoiceOver labels on the ring and controls.

## Run it
```bash
cd app
xcodegen
open StandupTimer.xcodeproj
```
Tests: `xcodebuild test -scheme StandupTimer -destination 'platform=iOS Simulator,name=iPhone 17 Pro' CODE_SIGNING_ALLOWED=NO`
- 10 unit tests (`Tests/SessionTests.swift`): shuffle keeps everyone once and avoids yesterday's opener; nudge and time-up fire once at 75 s and 90 s; a long gap (backgrounded app) fires time-up only; pause stops the clock and the meeting total; Next records spoken time; "go later" reorders and resumes their time; ending early marks the rest skipped; recap text; clock formatting.
- 1 UI test (`UITests/StandupUITests.swift`): adds three people, starts, parks a topic, taps Next through to the recap, and back home.

Screenshot helpers (launch arguments): `-demo` loads a made-up team and two parked topics, `-demoRun 2:79` opens the 3rd speaker 79 s into their turn (an index past the end opens the recap), `-reset` clears saved data.

## Files
- `app/App/Session.swift`: the standup logic (order, turn clock, pause, cues, "later", end), time formatting, recap text. No UI.
- `app/App/RunView.swift`: timer screen, haptics, park-a-topic sheet.
- `app/App/SummaryView.swift`: recap and the parking lot screen.
- `app/App/App.swift`: app entry, `TeamStore` (saved data), home screen.

## Decisions (made during the unattended run)
- Haptic at 15 s left as the item said, plus a second, stronger one at zero, because "time's up" is the moment people most often miss.
- Over time keeps counting (`+0:08`) instead of auto-advancing. Cutting someone off mid-sentence felt worse than a red screen.
- "Not ready, go later" keeps the time they already used, so it isn't a way to get a fresh 90 seconds.
- The shuffle avoids starting with yesterday's first speaker (when there's more than one person).
- The meeting total excludes pauses.
- Parked topics are shared across days rather than per meeting, so unfinished ones don't get lost.
- No sounds: standups are often on a call and a beep from one phone is noise for everyone. Haptics only.
- Haptics can't be felt in the simulator; they're the standard `UINotificationFeedbackGenerator` calls but worth a check on a real phone.
- Demo names in screenshots are made up.

## Next
- Live Activity so the countdown shows on the lock screen and Dynamic Island.
- Apple Watch companion that taps the wrist of whoever's speaking.
- Optional per-person history ("Marcus averages 1:40").
- Share a team list between phones with a link.
