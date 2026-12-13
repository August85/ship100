import Foundation

// The standup itself, with no UI: who speaks in what order, how long each turn has run,
// and when the nudge and time-up cues should fire. Time is always passed in, so tests can drive it.

struct Turn: Codable, Equatable {
    let name: String
    var spoken: TimeInterval = 0
    var done = false
}

enum Cue: Equatable {
    case nudge   // `nudgeAt` seconds left
    case timeUp  // turn length reached
}

struct Session {
    private(set) var turns: [Turn]
    private(set) var index = 0
    let turnLength: TimeInterval
    let nudgeAt: TimeInterval
    let startedAt: Date

    private var turnStartedAt: Date?          // nil while paused
    private var banked: TimeInterval = 0      // time spoken in this turn before the last pause
    private var nudged = false
    private var timeUpFired = false
    private var pausedAt: Date?
    private var pausedTotal: TimeInterval = 0
    private(set) var endedAt: Date?

    init(names: [String], turnLength: TimeInterval = 90, nudgeAt: TimeInterval = 15, now: Date = .now) {
        turns = names.map { Turn(name: $0) }
        self.turnLength = turnLength
        self.nudgeAt = min(nudgeAt, turnLength)
        startedAt = now
        turnStartedAt = turns.isEmpty ? nil : now
        if turns.isEmpty { endedAt = now }
    }

    /// Shuffles the names. If the shuffle puts `avoidFirst` at the front (yesterday's first speaker),
    /// they swap with someone else so the same person doesn't always open.
    static func shuffledOrder<R: RandomNumberGenerator>(_ names: [String], avoidFirst: String?, using rng: inout R) -> [String] {
        var order = names.shuffled(using: &rng)
        if order.count > 1, let avoid = avoidFirst, order[0] == avoid {
            let j = Int.random(in: 1..<order.count, using: &rng)
            order.swapAt(0, j)
        }
        return order
    }

    var isFinished: Bool { index >= turns.count }
    var isPaused: Bool { pausedAt != nil }
    var current: Turn? { isFinished ? nil : turns[index] }
    var upNext: Turn? { index + 1 < turns.count ? turns[index + 1] : nil }
    var position: Int { min(index + 1, turns.count) }

    func elapsed(at now: Date) -> TimeInterval {
        guard !isFinished else { return 0 }
        guard let start = turnStartedAt else { return banked }
        return banked + max(0, now.timeIntervalSince(start))
    }

    func remaining(at now: Date) -> TimeInterval { turnLength - elapsed(at: now) }

    /// 0 → 1 over the turn; stays at 1 once over time.
    func progress(at now: Date) -> Double { min(1, max(0, elapsed(at: now) / turnLength)) }

    func phase(at now: Date) -> Phase {
        let left = remaining(at: now)
        if left <= 0 { return .over }
        if left <= nudgeAt { return .wrapUp }
        return .talking
    }

    enum Phase { case talking, wrapUp, over }

    /// Wall-clock length of the meeting, not counting pauses.
    func meetingTime(at now: Date) -> TimeInterval {
        let end = endedAt ?? now
        let pausedNow = pausedAt.map { end.timeIntervalSince($0) } ?? 0
        return max(0, end.timeIntervalSince(startedAt) - pausedTotal - pausedNow)
    }

    /// Call often (a few times a second). Returns each cue once per turn, at the moment it's due.
    mutating func tick(at now: Date) -> [Cue] {
        guard !isFinished, !isPaused else { return [] }
        var cues: [Cue] = []
        let left = remaining(at: now)
        if !nudged && left <= nudgeAt && left > 0 { nudged = true; cues.append(.nudge) }
        if !timeUpFired && left <= 0 { timeUpFired = true; nudged = true; cues.append(.timeUp) }
        return cues
    }

    /// Current speaker is done; move to the next person.
    mutating func next(at now: Date) {
        guard !isFinished else { return }
        turns[index].spoken = elapsed(at: now)
        turns[index].done = true
        index += 1
        startTurn(at: now)
    }

    /// Current speaker isn't ready: send them to the back of the queue. Their time so far is kept.
    mutating func later(at now: Date) {
        guard !isFinished, index + 1 < turns.count else { return }
        var t = turns.remove(at: index)
        t.spoken = elapsed(at: now)
        turns.append(t)
        startTurn(at: now)
    }

    mutating func pause(at now: Date) {
        guard !isFinished, !isPaused else { return }
        banked = elapsed(at: now)
        turnStartedAt = nil
        pausedAt = now
    }

    mutating func resume(at now: Date) {
        guard let p = pausedAt else { return }
        pausedTotal += now.timeIntervalSince(p)
        pausedAt = nil
        turnStartedAt = now
    }

    mutating func end(at now: Date) {
        if isPaused { resume(at: now) }
        if !isFinished {
            turns[index].spoken = elapsed(at: now)
            turns[index].done = true
        }
        // Anyone who didn't get a turn stays not done.
        index = turns.count
        endedAt = now
        turnStartedAt = nil
    }

    private mutating func startTurn(at now: Date) {
        banked = isFinished ? 0 : turns[index].spoken
        nudged = banked >= turnLength - nudgeAt
        timeUpFired = banked >= turnLength
        pausedAt.map { pausedTotal += now.timeIntervalSince($0) }
        pausedAt = nil
        if isFinished {
            turnStartedAt = nil
            endedAt = now
        } else {
            turnStartedAt = now
        }
    }
}

enum Clock {
    /// 75 → "1:15", -8 → "-0:08"
    static func format(_ t: TimeInterval) -> String {
        let s = Int(abs(t).rounded(.down))
        return (t < 0 ? "-" : "") + String(format: "%d:%02d", s / 60, s % 60)
    }

    /// Countdown text: whole seconds left, rounded up while time remains, then "+0:08" once over.
    static func countdown(_ remaining: TimeInterval) -> String {
        if remaining > 0 {
            let s = Int(remaining.rounded(.up))
            return String(format: "%d:%02d", s / 60, s % 60)
        }
        let s = Int((-remaining).rounded(.down))
        return String(format: "+%d:%02d", s / 60, s % 60)
    }
}

/// Small seeded generator so shuffles are repeatable in tests and screenshots.
struct SplitMix64: RandomNumberGenerator {
    var state: UInt64
    init(seed: UInt64) { state = seed }
    mutating func next() -> UInt64 {
        state &+= 0x9E3779B97F4A7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9
        z = (z ^ (z >> 27)) &* 0x94D049BB133111EB
        return z ^ (z >> 31)
    }
}

/// Plain-text recap to paste into Slack or a doc.
func summaryText(turns: [Turn], parking: [ParkingItem], meeting: TimeInterval, turnLength: TimeInterval, date: Date = .now) -> String {
    let df = DateFormatter()
    df.dateStyle = .medium
    var lines = ["Standup, \(df.string(from: date)): \(Clock.format(meeting)) total"]
    for t in turns {
        let over = t.spoken > turnLength ? " (over by \(Clock.format(t.spoken - turnLength)))" : ""
        lines.append("• \(t.name): \(t.done ? Clock.format(t.spoken) + over : "skipped")")
    }
    let open = parking.filter { !$0.done }
    if !open.isEmpty {
        lines.append("")
        lines.append("Parking lot:")
        for p in open {
            lines.append("• \(p.text)" + (p.raisedBy.map { " (\($0))" } ?? ""))
        }
    }
    return lines.joined(separator: "\n")
}
