# Animal Sounds Safari

Day 32 of [Ship 100](https://august85.github.io/ship100/). iPhone app (SwiftUI, iOS 17+) for kids aged about 2–4.

**Live page:** https://august85.github.io/ship100/days/032-animal-sounds-safari/

## Plan (as built)
1. **Main flow:** a grid of 15 animals → tap one and it bounces, a bubble says "Moo!", and the voice says "Cow! Moo! Moo!" → tap the orange magnifier to play "find the animal": the voice asks "Where is the cow?", tap the right one of 3–4 big tiles, five finds a round, then a trophy and stars.
2. **Data:** none fetched. The animals are a list in `Animals.swift`. The voice is Apple's built-in speech (`AVSpeechSynthesizer`); the sound for each animal is spoken in its own pitch and speed (deep slow cow, squeaky fast mouse).
3. **No reading needed:** every control is a picture (magnifier + paw to play, house to go home, ear to hear the question again, circular arrow to play again).
4. **Game rules:** wrong taps never move on; the tapped animal says its own sound and the voice asks again. 3 choices for the first two finds, 4 after that. Stars: 3 if all five are found first time, 2 for three or four, 1 otherwise.
5. **Out of scope:** recorded real animal sounds, more animals or habitats, iPad layout, a parent settings screen.

## Run it
```bash
cd app
xcodegen
open AnimalSoundsSafari.xcodeproj
```
Tests: `xcodebuild test -scheme AnimalSoundsSafari -destination 'platform=iOS Simulator,name=iPhone 17 Pro' CODE_SIGNING_ALLOWED=NO`
- 6 unit tests (`Tests/FindGameTests.swift`): the animal list is well formed (unique ids and emoji, pitch and rate in the speech range); 200 seeded rounds each have 5 different animals, the target shown exactly once, no duplicate tiles, and the last answer never comes back as a distractor; 3, 3, 4, 4, 4 choices; wrong taps don't advance; stars; the same seed replays the same game.
- 1 UI test (`UITests/FindUITests.swift`): taps the cow, opens the game, reads the animal to find from the ear button, taps it five times, sees the trophy, plays again, goes home.

Screenshot helpers (launch arguments): `-silent` (no voice), `-seed N` (fixed game), `-demoTap cow` (bubble on the cow), `-demoGame`, `-demoFound` (bubble on the current answer), `-demoDone` (end screen).

## Files
- `app/App/Animals.swift`: the 15 animals: emoji, name, the spoken sound, the bubble word, voice pitch/speed, tile colour.
- `app/App/FindGame.swift`: the game, no UI. Seedable SplitMix64 random generator so tests and screenshots replay.
- `app/App/App.swift`: voice, haptics, the explore grid, the find game screen and the trophy screen.

## Decisions (made during the unattended run)
- **Spoken sounds, not recordings.** Bundling recorded animal sounds would mean downloading audio files from somewhere and checking their licences, which an unattended run shouldn't do. Apple's voice saying "Moo! Moo!" in a low slow voice is clear, works offline, and is what a grown-up would do anyway. Recorded sounds are the obvious upgrade.
- Speech plays when the phone is on silent (audio session `.playback`), because the app is useless without sound.
- The question is asked by name **and** sound ("Where is the cow? Moo! Moo!"), so a child who knows the sound but not the word can still play.
- Animal names are shown nowhere except the small bubble word; everything a child needs is spoken. VoiceOver reads each tile's name.
- Animals chosen for sounds a toddler can copy: cow, pig, sheep, horse, chicken, duck, dog, cat, mouse, frog, owl, bee, lion, elephant ("toot toot"), monkey.
- Light mode is a daytime savanna with a sun; dark mode is a night safari with a moon.
- The voice and timings weren't heard in this unattended run (the simulator was run silent for screenshots), so the pitch settings are worth a listen on a real phone. Everything else was checked with unit and UI tests and simulator screenshots.

## Next
- Recorded real animal sounds (with clear licences).
- "Which one says moo?" mode: sound only, no name.
- Habitats (farm, jungle, ocean) and an iPad layout.
