import SwiftUI

/// One animal on the safari. `say` is what the voice reads for the sound;
/// `bubble` is the short word shown in the speech bubble for grown-ups.
struct Animal: Identifiable, Hashable {
    let id: String
    let emoji: String
    let name: String
    let say: String
    let bubble: String
    /// Voice pitch for the sound (0.5 = deep, 2.0 = squeaky).
    let pitch: Float
    /// Voice speed for the sound (AVSpeechUtterance rate, 0...1).
    let rate: Float
    let tint: Color
}

enum Zoo {
    static let all: [Animal] = [
        Animal(id: "cow", emoji: "🐄", name: "cow", say: "Moo! Moo!", bubble: "Moo!", pitch: 0.55, rate: 0.32, tint: Color(red: 0.98, green: 0.85, blue: 0.86)),
        Animal(id: "pig", emoji: "🐖", name: "pig", say: "Oink oink!", bubble: "Oink!", pitch: 1.3, rate: 0.5, tint: Color(red: 1.00, green: 0.80, blue: 0.86)),
        Animal(id: "sheep", emoji: "🐑", name: "sheep", say: "Baa! Baa!", bubble: "Baa!", pitch: 1.5, rate: 0.35, tint: Color(red: 0.92, green: 0.92, blue: 0.96)),
        Animal(id: "horse", emoji: "🐎", name: "horse", say: "Neigh!", bubble: "Neigh!", pitch: 1.7, rate: 0.3, tint: Color(red: 0.94, green: 0.84, blue: 0.72)),
        Animal(id: "chicken", emoji: "🐔", name: "chicken", say: "Cluck cluck cluck!", bubble: "Cluck!", pitch: 1.8, rate: 0.6, tint: Color(red: 1.00, green: 0.93, blue: 0.70)),
        Animal(id: "duck", emoji: "🦆", name: "duck", say: "Quack quack!", bubble: "Quack!", pitch: 1.6, rate: 0.55, tint: Color(red: 0.78, green: 0.92, blue: 0.82)),
        Animal(id: "dog", emoji: "🐕", name: "dog", say: "Woof! Woof!", bubble: "Woof!", pitch: 0.8, rate: 0.5, tint: Color(red: 0.93, green: 0.86, blue: 0.78)),
        Animal(id: "cat", emoji: "🐈", name: "cat", say: "Meow!", bubble: "Meow!", pitch: 1.9, rate: 0.3, tint: Color(red: 1.00, green: 0.88, blue: 0.75)),
        Animal(id: "mouse", emoji: "🐭", name: "mouse", say: "Squeak squeak!", bubble: "Squeak!", pitch: 2.0, rate: 0.6, tint: Color(red: 0.88, green: 0.88, blue: 0.90)),
        Animal(id: "frog", emoji: "🐸", name: "frog", say: "Ribbit! Ribbit!", bubble: "Ribbit!", pitch: 0.7, rate: 0.5, tint: Color(red: 0.78, green: 0.94, blue: 0.70)),
        Animal(id: "owl", emoji: "🦉", name: "owl", say: "Hoo! Hoo!", bubble: "Hoo hoo!", pitch: 0.7, rate: 0.28, tint: Color(red: 0.86, green: 0.80, blue: 0.94)),
        Animal(id: "bee", emoji: "🐝", name: "bee", say: "Buzzzz! Buzzzz!", bubble: "Buzz!", pitch: 1.4, rate: 0.4, tint: Color(red: 1.00, green: 0.95, blue: 0.62)),
        Animal(id: "lion", emoji: "🦁", name: "lion", say: "Roar!", bubble: "Roar!", pitch: 0.5, rate: 0.3, tint: Color(red: 1.00, green: 0.84, blue: 0.60)),
        Animal(id: "elephant", emoji: "🐘", name: "elephant", say: "Toot toot!", bubble: "Toot!", pitch: 0.9, rate: 0.4, tint: Color(red: 0.82, green: 0.88, blue: 0.96)),
        Animal(id: "monkey", emoji: "🐒", name: "monkey", say: "Ooh ooh! Ah ah!", bubble: "Ooh ooh ah ah!", pitch: 1.6, rate: 0.55, tint: Color(red: 0.92, green: 0.82, blue: 0.70)),
    ]

    static func animal(_ id: String) -> Animal? { all.first { $0.id == id } }
}
