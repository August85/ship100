import XCTest
@testable import StandupTimer

final class SessionTests: XCTestCase {
    let t0 = Date(timeIntervalSinceReferenceDate: 1_000_000)
    func at(_ s: TimeInterval) -> Date { t0.addingTimeInterval(s) }

    func testShuffleKeepsEveryoneOnce() {
        var rng = SplitMix64(seed: 42)
        let names = ["A", "B", "C", "D", "E"]
        for _ in 0..<50 {
            let order = Session.shuffledOrder(names, avoidFirst: nil, using: &rng)
            XCTAssertEqual(order.sorted(), names)
        }
    }

    func testShuffleAvoidsYesterdaysOpener() {
        var rng = SplitMix64(seed: 1)
        for _ in 0..<200 {
            let order = Session.shuffledOrder(["A", "B", "C"], avoidFirst: "A", using: &rng)
            XCTAssertNotEqual(order.first, "A")
            XCTAssertEqual(order.sorted(), ["A", "B", "C"])
        }
        // With one person there's nobody to swap with.
        XCTAssertEqual(Session.shuffledOrder(["A"], avoidFirst: "A", using: &rng), ["A"])
    }

    func testNudgeAndTimeUpFireOnceAtTheRightTime() {
        var s = Session(names: ["A", "B"], turnLength: 90, nudgeAt: 15, now: t0)
        XCTAssertEqual(s.tick(at: at(74.9)), [])
        XCTAssertEqual(s.tick(at: at(75)), [.nudge])
        XCTAssertEqual(s.tick(at: at(80)), [])
        XCTAssertEqual(s.phase(at: at(80)), .wrapUp)
        XCTAssertEqual(s.tick(at: at(90)), [.timeUp])
        XCTAssertEqual(s.tick(at: at(120)), [])
        XCTAssertEqual(s.phase(at: at(120)), .over)
        XCTAssertEqual(Clock.countdown(s.remaining(at: at(98.4))), "+0:08")

        // Next person gets fresh cues.
        s.next(at: at(100))
        XCTAssertEqual(s.current?.name, "B")
        XCTAssertEqual(s.tick(at: at(170)), [])
        XCTAssertEqual(s.tick(at: at(175)), [.nudge])
    }

    func testSkippingPastBothCuesInOneTickFiresTimeUpOnly() {
        var s = Session(names: ["A"], turnLength: 90, nudgeAt: 15, now: t0)
        XCTAssertEqual(s.tick(at: at(200)), [.timeUp])   // e.g. app was in the background
        XCTAssertEqual(s.tick(at: at(201)), [])
    }

    func testPauseStopsTheClock() {
        var s = Session(names: ["A", "B"], turnLength: 90, now: t0)
        s.pause(at: at(30))
        XCTAssertTrue(s.isPaused)
        XCTAssertEqual(s.elapsed(at: at(500)), 30, accuracy: 0.001)
        XCTAssertEqual(s.tick(at: at(500)), [])
        s.resume(at: at(500))
        XCTAssertEqual(s.elapsed(at: at(510)), 40, accuracy: 0.001)
        XCTAssertEqual(s.meetingTime(at: at(510)), 40, accuracy: 0.001)
    }

    func testNextRecordsSpokenTimeAndFinishes() {
        var s = Session(names: ["A", "B", "C"], turnLength: 90, now: t0)
        s.next(at: at(60))
        s.next(at: at(160))
        XCTAssertEqual(s.upNext, nil)
        s.next(at: at(200))
        XCTAssertTrue(s.isFinished)
        XCTAssertEqual(s.turns.map(\.spoken), [60, 100, 40])
        XCTAssertEqual(s.meetingTime(at: at(999)), 200, accuracy: 0.001)   // clock stops at the end
        s.next(at: at(300))  // no-op once finished
        XCTAssertEqual(s.turns.count, 3)
    }

    func testLaterMovesToTheBackAndKeepsTheirTime() {
        var s = Session(names: ["A", "B", "C"], turnLength: 90, nudgeAt: 15, now: t0)
        s.later(at: at(20))          // A isn't ready
        XCTAssertEqual(s.turns.map(\.name), ["B", "C", "A"])
        XCTAssertEqual(s.current?.name, "B")
        XCTAssertEqual(s.elapsed(at: at(20)), 0, accuracy: 0.001)
        s.next(at: at(80))
        s.next(at: at(140))
        XCTAssertEqual(s.current?.name, "A")
        XCTAssertEqual(s.elapsed(at: at(140)), 20, accuracy: 0.001)   // picks up where they left off
        XCTAssertEqual(s.tick(at: at(195)), [.nudge])                 // 20 + 55 = 75 s spoken
        s.later(at: at(196))         // last in line: nowhere to move
        XCTAssertEqual(s.current?.name, "A")
        s.next(at: at(200))
        XCTAssertEqual(s.turns.map(\.spoken), [60, 60, 80])
    }

    func testEndMarksTheRestSkipped() {
        var s = Session(names: ["A", "B", "C"], turnLength: 90, now: t0)
        s.next(at: at(50))
        s.end(at: at(70))
        XCTAssertTrue(s.isFinished)
        XCTAssertEqual(s.turns.map(\.done), [true, true, false])
        let text = summaryText(turns: s.turns, parking: [ParkingItem(text: "Deploy freeze?", raisedBy: "B")],
                               meeting: s.meetingTime(at: at(70)), turnLength: 90, date: t0)
        XCTAssertTrue(text.contains("1:10 total"))
        XCTAssertTrue(text.contains("• A: 0:50"))
        XCTAssertTrue(text.contains("• C: skipped"))
        XCTAssertTrue(text.contains("• Deploy freeze? (B)"))
    }

    func testSummaryFlagsOverruns() {
        let text = summaryText(turns: [Turn(name: "A", spoken: 104, done: true)], parking: [], meeting: 104, turnLength: 90)
        XCTAssertTrue(text.contains("• A: 1:44 (over by 0:14)"))
        XCTAssertFalse(text.contains("Parking lot"))
    }

    func testClockFormatting() {
        XCTAssertEqual(Clock.format(75), "1:15")
        XCTAssertEqual(Clock.countdown(90), "1:30")
        XCTAssertEqual(Clock.countdown(14.2), "0:15")   // rounds up while counting down
        XCTAssertEqual(Clock.countdown(0), "+0:00")
        XCTAssertEqual(Clock.countdown(-61), "+1:01")
    }
}
