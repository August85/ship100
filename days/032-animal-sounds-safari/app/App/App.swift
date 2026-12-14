import SwiftUI
import AVFoundation
import UIKit

// Animal Sounds Safari: Day 32 of Ship 100.
// Tap an animal to hear its name and sound; tap the magnifier to play "find the cow".
@main
struct Ship100App: App {
    var body: some Scene {
        WindowGroup { RootView() }
    }
}

// MARK: - Voice

/// Apple's built-in speech. The name is said in a normal voice, then the sound
/// in a voice pitched for the animal (deep cow, squeaky mouse).
@MainActor
final class Voice {
    static let shared = Voice()
    private let synth = AVSpeechSynthesizer()
    private let voice = AVSpeechSynthesisVoice(language: "en-US")

    private init() {
        // Play even when the phone is on silent: this app is all sound.
        try? AVAudioSession.sharedInstance().setCategory(.playback, options: [.duckOthers])
        try? AVAudioSession.sharedInstance().setActive(true)
    }

    func stop() { synth.stopSpeaking(at: .immediate) }

    /// Queue lines after stopping whatever is playing. Each line is (text, pitch, rate).
    func say(_ lines: [(String, Float, Float)]) {
        stop()
        for (i, line) in lines.enumerated() {
            let u = AVSpeechUtterance(string: line.0)
            u.voice = voice
            u.pitchMultiplier = line.1
            u.rate = line.2
            u.preUtteranceDelay = i == 0 ? 0 : 0.12
            synth.speak(u)
        }
    }

    func introduce(_ a: Animal) {
        say([(a.name.capitalized + "!", 1.1, 0.45), (a.say, a.pitch, a.rate)])
    }

    func ask(_ a: Animal) {
        say([("Where is the \(a.name)?", 1.1, 0.45), (a.say, a.pitch, a.rate)])
    }

    func wrong(tapped: Animal, want: Animal) {
        say([("That's the \(tapped.name).", 1.1, 0.45), (tapped.say, tapped.pitch, tapped.rate),
             ("Can you find the \(want.name)?", 1.1, 0.45)])
    }

    func right(_ a: Animal, next: Animal?) {
        var lines: [(String, Float, Float)] = [("Yes! You found the \(a.name)!", 1.2, 0.48), (a.say, a.pitch, a.rate)]
        if let next { lines.append(("Where is the \(next.name)?", 1.1, 0.45)) }
        say(lines)
    }

    func cheer() { say([("Hooray! You found them all!", 1.25, 0.47)]) }
}

enum Haptics {
    static func tap() { UIImpactFeedbackGenerator(style: .soft).impactOccurred() }
    static func good() { UINotificationFeedbackGenerator().notificationOccurred(.success) }
    static func nope() { UIImpactFeedbackGenerator(style: .rigid).impactOccurred(intensity: 0.5) }
}

// MARK: - Launch arguments (screenshot and test helpers)

enum Demo {
    static let args = ProcessInfo.processInfo.arguments
    static func value(_ key: String) -> String? {
        guard let i = args.firstIndex(of: key), i + 1 < args.count else { return nil }
        return args[i + 1]
    }
    static var seed: UInt64? { value("-seed").flatMap(UInt64.init) }
    static var startInGame: Bool { args.contains("-demoGame") || args.contains("-demoDone") }
    static var silent: Bool { args.contains("-silent") }
}

// MARK: - Root

struct RootView: View {
    @State private var playing = Demo.startInGame

    var body: some View {
        ZStack {
            SafariBackground()
            if playing {
                FindView(onHome: { withAnimation(.spring) { playing = false } })
                    .transition(.move(edge: .trailing))
            } else {
                ExploreView(onPlay: { withAnimation(.spring) { playing = true } })
                    .transition(.move(edge: .leading))
            }
        }
    }
}

struct SafariBackground: View {
    @Environment(\.colorScheme) private var scheme
    var body: some View {
        let night = scheme == .dark
        ZStack(alignment: .topTrailing) {
            LinearGradient(
                colors: night
                    ? [Color(red: 0.06, green: 0.09, blue: 0.22), Color(red: 0.08, green: 0.20, blue: 0.16)]
                    : [Color(red: 0.62, green: 0.85, blue: 0.98), Color(red: 0.80, green: 0.93, blue: 0.70)],
                startPoint: .top, endPoint: .bottom)
            Circle()
                .fill(night ? Color(white: 0.92) : Color(red: 1.0, green: 0.84, blue: 0.30))
                .frame(width: 120, height: 120)
                .shadow(color: (night ? Color.white : Color.yellow).opacity(0.5), radius: 30)
                .offset(x: 30, y: -30)
                .accessibilityHidden(true)
        }
        .ignoresSafeArea()
    }
}

// MARK: - Explore: tap an animal to hear it

struct ExploreView: View {
    var onPlay: () -> Void
    @State private var speaking: String? = Demo.value("-demoTap")
    @State private var bounce: [String: Int] = [:]

    private let columns = Array(repeating: GridItem(.flexible(), spacing: 12), count: 3)

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text("🦒").font(.system(size: 40)).accessibilityHidden(true)
                Spacer()
                PlayButton(action: onPlay)
            }
            .padding(.horizontal, 20)
            .padding(.top, 8)

            ScrollView {
                LazyVGrid(columns: columns, spacing: 12) {
                    ForEach(Zoo.all) { a in
                        AnimalTile(animal: a, size: 64, bubble: speaking == a.id ? a.bubble : nil,
                                   bounceTrigger: bounce[a.id, default: 0])
                            .onTapGesture { tap(a) }
                    }
                }
                .padding(.horizontal, 16)
                .padding(.top, 24)
                .padding(.bottom, 32)
            }
        }
    }

    private func tap(_ a: Animal) {
        Haptics.tap()
        bounce[a.id, default: 0] += 1
        withAnimation(.spring(response: 0.3, dampingFraction: 0.6)) { speaking = a.id }
        Voice.shared.introduce(a)
        let id = a.id
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.2) {
            if speaking == id { withAnimation(.easeOut) { speaking = nil } }
        }
    }
}

struct PlayButton: View {
    var action: () -> Void
    var body: some View {
        Button(action: action) {
            HStack(spacing: 6) {
                Image(systemName: "magnifyingglass").font(.system(size: 26, weight: .heavy))
                Text("🐾").font(.system(size: 26))
            }
            .foregroundStyle(.white)
            .padding(.horizontal, 22)
            .frame(height: 64)
            .background(Capsule().fill(Color(red: 0.95, green: 0.45, blue: 0.20)))
            .shadow(color: .black.opacity(0.2), radius: 6, y: 3)
        }
        .accessibilityLabel("Play find the animal")
        .accessibilityIdentifier("play")
    }
}

/// A big rounded card with the emoji. Bounces when `bounceTrigger` changes,
/// shakes when `shakeTrigger` changes.
struct AnimalTile: View {
    let animal: Animal
    var size: CGFloat
    var bubble: String? = nil
    var bounceTrigger: Int = 0
    var shakeTrigger: Int = 0
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        ZStack(alignment: .top) {
            RoundedRectangle(cornerRadius: 26, style: .continuous)
                .fill(scheme == .dark ? animal.tint.opacity(0.28) : animal.tint)
                .overlay(RoundedRectangle(cornerRadius: 26, style: .continuous)
                    .strokeBorder(.white.opacity(scheme == .dark ? 0.15 : 0.7), lineWidth: 3))
                .shadow(color: .black.opacity(0.12), radius: 5, y: 3)
            Text(animal.emoji)
                .font(.system(size: size))
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .keyframeAnimator(initialValue: Pose(), trigger: bounceTrigger) { v, p in
                    v.scaleEffect(p.scale).rotationEffect(.degrees(p.angle)).offset(y: p.lift)
                } keyframes: { _ in
                    KeyframeTrack(\.scale) {
                        SpringKeyframe(1.25, duration: 0.18)
                        SpringKeyframe(1.0, duration: 0.4)
                    }
                    KeyframeTrack(\.lift) {
                        SpringKeyframe(-14, duration: 0.18)
                        SpringKeyframe(0, duration: 0.4)
                    }
                    KeyframeTrack(\.angle) {
                        LinearKeyframe(-8, duration: 0.1)
                        LinearKeyframe(8, duration: 0.15)
                        LinearKeyframe(-4, duration: 0.12)
                        LinearKeyframe(0, duration: 0.12)
                    }
                }
            if let bubble {
                Text(bubble)
                    .font(.system(size: 17, weight: .heavy, design: .rounded))
                    .foregroundStyle(.black)
                    .padding(.horizontal, 10).padding(.vertical, 5)
                    .background(Capsule().fill(.white).shadow(radius: 2))
                    .offset(y: -14)
                    .transition(.scale(scale: 0.3, anchor: .bottom).combined(with: .opacity))
                    .accessibilityHidden(true)
            }
        }
        .aspectRatio(1, contentMode: .fit)
        .modifier(Shake(amount: CGFloat(shakeTrigger)))
        .animation(.linear(duration: 0.4), value: shakeTrigger)
        .contentShape(Rectangle())
        .accessibilityElement()
        .accessibilityLabel(animal.name)
        .accessibilityAddTraits(.isButton)
        .accessibilityIdentifier("animal-\(animal.id)")
    }

    struct Pose { var scale = 1.0; var angle = 0.0; var lift = 0.0 }
}

struct Shake: GeometryEffect {
    var amount: CGFloat
    var animatableData: CGFloat { get { amount } set { amount = newValue } }
    func effectValue(size: CGSize) -> ProjectionTransform {
        ProjectionTransform(CGAffineTransform(translationX: 10 * sin(amount * .pi * 4), y: 0))
    }
}

// MARK: - Find the animal

struct FindView: View {
    var onHome: () -> Void
    @State private var game = FindGame(seed: Demo.seed ?? UInt64.random(in: 1...UInt64.max))
    @State private var bounce: [String: Int] = [:]
    @State private var shake: [String: Int] = [:]
    @State private var found: String?
    @State private var locked = false

    var body: some View {
        VStack(spacing: 16) {
            HStack(spacing: 12) {
                RoundIcon(system: "house.fill", color: Color(red: 0.30, green: 0.55, blue: 0.85), label: "Home", id: "home") {
                    Voice.shared.stop(); onHome()
                }
                Spacer()
                ProgressDots(done: game.index, total: FindGame.findsPerRound)
                Spacer()
                Color.clear.frame(width: 64, height: 64) // balances the home button
            }
            .padding(.horizontal, 20)
            .padding(.top, 8)

            if game.isOver {
                Celebration(stars: game.stars) {
                    game.newRound(); found = nil
                    if let t = game.target { Voice.shared.ask(t) }
                }
            } else {
                Spacer(minLength: 0)
                ListenButton(label: game.target.map { "Hear it again: where is the \($0.name)?" } ?? "Hear it again",
                             value: game.target?.id ?? "", pulse: game.index) {
                    if let t = game.target { Voice.shared.ask(t) }
                }
                Spacer(minLength: 0)
                // Two per row; an odd last tile sits in the middle.
                VStack(spacing: 16) {
                    ForEach(Array(stride(from: 0, to: game.choices.count, by: 2)), id: \.self) { start in
                        HStack(spacing: 16) {
                            ForEach(game.choices[start..<min(start + 2, game.choices.count)]) { a in
                                AnimalTile(animal: a, size: 88,
                                           bubble: found == a.id ? a.bubble : nil,
                                           bounceTrigger: bounce[a.id, default: 0],
                                           shakeTrigger: shake[a.id, default: 0])
                                    .frame(maxWidth: 170)
                                    .onTapGesture { tap(a) }
                            }
                        }
                    }
                }
                .padding(.horizontal, 20)
                .id(game.index) // fresh grid for each question
                .transition(.asymmetric(insertion: .scale(scale: 0.8).combined(with: .opacity), removal: .opacity))
                Spacer(minLength: 0)
            }
        }
        .onAppear(perform: setUp)
    }

    private func setUp() {
        if Demo.args.contains("-demoDone") {
            // Screenshot helper: finish a round with every find right first time.
            while let t = game.target { _ = game.tap(t) }
            return
        }
        if Demo.args.contains("-demoFound") { found = game.target?.id }
        if !Demo.silent, let t = game.target {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { Voice.shared.ask(t) }
        }
    }

    private func tap(_ a: Animal) {
        guard !locked, let want = game.target else { return }
        if a.id != want.id {
            _ = game.tap(a)
            Haptics.nope()
            shake[a.id, default: 0] += 1
            Voice.shared.wrong(tapped: a, want: want)
            return
        }
        // Right: bounce and show the sound for a moment, then move on.
        Haptics.good()
        bounce[a.id, default: 0] += 1
        withAnimation(.spring(response: 0.3, dampingFraction: 0.6)) { found = a.id }
        locked = true
        var peek = game
        _ = peek.tap(a)
        Voice.shared.right(a, next: peek.target)
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.6) {
            withAnimation(.spring(response: 0.45, dampingFraction: 0.8)) {
                game = peek
                found = nil
            }
            locked = false
            if game.isOver {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { Voice.shared.cheer() }
            }
        }
    }
}

/// The big "listen" button above the tiles: says "Where is the cow?" again.
/// Its accessibility value is the animal to find (the UI test reads it).
struct ListenButton: View {
    let label: String
    let value: String
    let pulse: Int
    let action: () -> Void
    @State private var ring = false

    var body: some View {
        Button(action: action) {
            ZStack {
                Circle().stroke(Color.white.opacity(0.6), lineWidth: 4)
                    .frame(width: 118, height: 118)
                    .scaleEffect(ring ? 1.25 : 0.95)
                    .opacity(ring ? 0 : 1)
                Circle().fill(Color(red: 0.55, green: 0.40, blue: 0.85))
                    .frame(width: 110, height: 110)
                    .shadow(color: .black.opacity(0.2), radius: 6, y: 3)
                HStack(spacing: 2) {
                    Image(systemName: "ear.fill").font(.system(size: 40, weight: .bold))
                    Image(systemName: "wave.3.right").font(.system(size: 22, weight: .bold))
                }
                .foregroundStyle(.white)
            }
        }
        .accessibilityLabel(label)
        .accessibilityValue(value)
        .accessibilityIdentifier("target")
        .onAppear { pulseOnce() }
        .onChange(of: pulse) { pulseOnce() }
    }

    private func pulseOnce() {
        ring = false
        withAnimation(.easeOut(duration: 1.2).repeatCount(3, autoreverses: false)) { ring = true }
    }
}

struct RoundIcon: View {
    let system: String
    let color: Color
    let label: String
    let id: String
    let action: () -> Void
    var body: some View {
        Button(action: action) {
            Image(systemName: system)
                .font(.system(size: 26, weight: .bold))
                .foregroundStyle(.white)
                .frame(width: 64, height: 64)
                .background(Circle().fill(color))
                .shadow(color: .black.opacity(0.2), radius: 5, y: 3)
        }
        .accessibilityLabel(label)
        .accessibilityIdentifier(id)
    }
}

struct ProgressDots: View {
    let done: Int
    let total: Int
    var body: some View {
        HStack(spacing: 6) {
            ForEach(0..<total, id: \.self) { i in
                Image(systemName: i < done ? "star.fill" : "star")
                    .font(.system(size: 20, weight: .bold))
                    .foregroundStyle(i < done ? Color.yellow : Color.white.opacity(0.85))
                    .shadow(color: .black.opacity(0.25), radius: 1, y: 1)
                    .scaleEffect(i < done ? 1.15 : 1)
                    .animation(.spring(response: 0.3, dampingFraction: 0.5), value: done)
            }
        }
        .accessibilityElement()
        .accessibilityLabel("\(done) of \(total) found")
    }
}

struct Celebration: View {
    let stars: Int
    var onAgain: () -> Void
    @State private var fall = false
    private let confetti = ["🎈", "⭐️", "🎉", "🌟", "🎈", "✨", "🦁", "🐘", "🐒", "🎈", "⭐️", "🎉"]

    var body: some View {
        ZStack {
            GeometryReader { geo in
                ForEach(confetti.indices, id: \.self) { i in
                    Text(confetti[i])
                        .font(.system(size: 34))
                        .position(x: geo.size.width * CGFloat(i * 37 % 100) / 100 + 10,
                                  y: fall ? geo.size.height * (0.04 + CGFloat(i * 53 % 22) / 100) : -40 - CGFloat(i * 30))
                        .animation(.spring(response: 1.4, dampingFraction: 0.7).delay(Double(i) * 0.06), value: fall)
                }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)

            VStack(spacing: 24) {
                Spacer()
                Text("🏆").font(.system(size: 120)).accessibilityHidden(true)
                HStack(spacing: 10) {
                    ForEach(0..<3, id: \.self) { i in
                        Image(systemName: i < stars ? "star.fill" : "star")
                            .font(.system(size: 48, weight: .bold))
                            .foregroundStyle(i < stars ? Color.yellow : Color.white.opacity(0.7))
                            .shadow(color: .black.opacity(0.25), radius: 2, y: 2)
                    }
                }
                .accessibilityElement()
                .accessibilityLabel("\(stars) of 3 stars")
                .accessibilityIdentifier("celebrate")
                Spacer()
                RoundIcon(system: "arrow.counterclockwise", color: Color(red: 0.95, green: 0.45, blue: 0.20), label: "Play again", id: "again", action: onAgain)
                    .scaleEffect(1.5)
                    .padding(.bottom, 56)
            }
        }
        .onAppear { fall = true }
    }
}

#Preview { RootView() }
