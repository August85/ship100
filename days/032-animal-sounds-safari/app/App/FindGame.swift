import Foundation

/// Small, seedable random generator so rounds can be replayed in tests and screenshots.
struct SplitMix64: RandomNumberGenerator {
    private var state: UInt64
    init(seed: UInt64) { state = seed }
    mutating func next() -> UInt64 {
        state &+= 0x9E3779B97F4A7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9
        z = (z ^ (z >> 27)) &* 0x94D049BB133111EB
        return z ^ (z >> 31)
    }
}

/// "Find the cow": a round of `findsPerRound` questions. No UI in here.
struct FindGame {
    enum TapResult: Equatable { case correct, wrong, roundOver }

    static let findsPerRound = 5

    let animals: [Animal]
    private(set) var targets: [Animal] = []
    private(set) var index = 0
    private(set) var choices: [Animal] = []
    /// Wrong taps on the current question.
    private(set) var missesThisFind = 0
    /// Finds answered right on the first try, for the stars at the end.
    private(set) var firstTryFinds = 0
    private var rng: SplitMix64

    init(animals: [Animal] = Zoo.all, seed: UInt64 = UInt64.random(in: 1...UInt64.max)) {
        precondition(animals.count >= Self.findsPerRound && animals.count >= 4)
        self.animals = animals
        self.rng = SplitMix64(seed: seed)
        newRound()
    }

    var target: Animal? { index < targets.count ? targets[index] : nil }
    var isOver: Bool { index >= targets.count }
    /// 3 choices for the first two finds, then 4.
    var choiceCount: Int { index < 2 ? 3 : 4 }

    mutating func newRound() {
        targets = Array(animals.shuffled(using: &rng).prefix(Self.findsPerRound))
        index = 0
        firstTryFinds = 0
        makeChoices()
    }

    /// Tapping an animal. Wrong taps never move on: the child keeps looking.
    mutating func tap(_ animal: Animal) -> TapResult {
        guard let target else { return .roundOver }
        guard animal.id == target.id else {
            missesThisFind += 1
            return .wrong
        }
        if missesThisFind == 0 { firstTryFinds += 1 }
        index += 1
        if isOver { choices = []; missesThisFind = 0; return .roundOver }
        makeChoices()
        return .correct
    }

    /// Stars for the finished round: 3 if nearly everything was first try.
    var stars: Int {
        switch firstTryFinds {
        case Self.findsPerRound...: return 3
        case 3...: return 2
        default: return 1
        }
    }

    private mutating func makeChoices() {
        missesThisFind = 0
        guard let target else { choices = []; return }
        // Avoid putting the previous target back in as a distractor, so the same
        // animal isn't sitting in the same grid twice in a row.
        let previous = index > 0 ? targets[index - 1].id : nil
        var pool = animals.filter { $0.id != target.id && $0.id != previous }.shuffled(using: &rng)
        if pool.count < choiceCount - 1 { pool = animals.filter { $0.id != target.id }.shuffled(using: &rng) }
        choices = (Array(pool.prefix(choiceCount - 1)) + [target]).shuffled(using: &rng)
    }
}
