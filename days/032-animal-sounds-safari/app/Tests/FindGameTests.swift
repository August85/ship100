import XCTest
@testable import AnimalSoundsSafari

final class FindGameTests: XCTestCase {
    func testZooIsWellFormed() {
        XCTAssertEqual(Set(Zoo.all.map(\.id)).count, Zoo.all.count, "ids are unique")
        XCTAssertEqual(Set(Zoo.all.map(\.emoji)).count, Zoo.all.count, "emoji are unique")
        for a in Zoo.all {
            XCTAssertFalse(a.name.isEmpty); XCTAssertFalse(a.say.isEmpty); XCTAssertFalse(a.bubble.isEmpty)
            XCTAssert((0.5...2.0).contains(a.pitch), "\(a.id) pitch in AVSpeech range")
            XCTAssert((0...1).contains(a.rate), "\(a.id) rate in AVSpeech range")
        }
    }

    func testRoundShape() {
        for seed in UInt64(1)...200 {
            var g = FindGame(seed: seed)
            XCTAssertEqual(Set(g.targets.map(\.id)).count, FindGame.findsPerRound, "5 different animals to find")
            var previous: String?
            while let t = g.target {
                XCTAssertEqual(g.choices.count, g.choiceCount)
                XCTAssertEqual(g.choices.filter { $0.id == t.id }.count, 1, "target shown exactly once")
                XCTAssertEqual(Set(g.choices.map(\.id)).count, g.choices.count, "no duplicate tiles")
                if let previous { XCTAssertFalse(g.choices.contains { $0.id == previous }, "last answer isn't a distractor") }
                previous = t.id
                _ = g.tap(t)
            }
            XCTAssertTrue(g.isOver)
        }
    }

    func testChoiceCountGrows() {
        var g = FindGame(seed: 7)
        var counts: [Int] = []
        while let t = g.target { counts.append(g.choices.count); _ = g.tap(t) }
        XCTAssertEqual(counts, [3, 3, 4, 4, 4])
    }

    func testWrongTapsDontAdvance() {
        var g = FindGame(seed: 42)
        let t = g.target!
        let wrong = g.choices.first { $0.id != t.id }!
        XCTAssertEqual(g.tap(wrong), .wrong)
        XCTAssertEqual(g.tap(wrong), .wrong)
        XCTAssertEqual(g.index, 0)
        XCTAssertEqual(g.target?.id, t.id)
        XCTAssertEqual(g.missesThisFind, 2)
        XCTAssertEqual(g.tap(t), .correct)
        XCTAssertEqual(g.missesThisFind, 0)
        XCTAssertEqual(g.firstTryFinds, 0)
    }

    func testStarsAndReplay() {
        var perfect = FindGame(seed: 3)
        var results: [FindGame.TapResult] = []
        while let t = perfect.target { results.append(perfect.tap(t)) }
        XCTAssertEqual(results, [.correct, .correct, .correct, .correct, .roundOver])
        XCTAssertEqual(perfect.stars, 3)
        XCTAssertEqual(perfect.tap(Zoo.all[0]), .roundOver, "taps after the end do nothing")

        var messy = FindGame(seed: 3)
        while let t = messy.target {
            if let w = messy.choices.first(where: { $0.id != t.id }) { _ = messy.tap(w) }
            _ = messy.tap(t)
        }
        XCTAssertEqual(messy.stars, 1, "everyone gets at least one star")

        perfect.newRound()
        XCTAssertFalse(perfect.isOver)
        XCTAssertEqual(perfect.index, 0)
        XCTAssertEqual(perfect.firstTryFinds, 0)
    }

    func testSameSeedSameGame() {
        let a = FindGame(seed: 99), b = FindGame(seed: 99)
        XCTAssertEqual(a.targets.map(\.id), b.targets.map(\.id))
        XCTAssertEqual(a.choices.map(\.id), b.choices.map(\.id))
    }
}
