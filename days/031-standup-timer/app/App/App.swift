import SwiftUI

// Standup Timer: Day 31 of Ship 100.
@main
struct Ship100App: App {
    var body: some Scene {
        WindowGroup { ContentView() }
    }
}

struct ContentView: View {
    var body: some View {
        NavigationStack {
            VStack(spacing: 12) {
                Text("Standup Timer").font(.largeTitle.bold())
                Text("Shuffles the team order, gives each person 90 seconds with a haptic nudge at 15 seconds left, and keeps a parking-lot list.").foregroundStyle(.secondary).multilineTextAlignment(.center)
            }
            .padding()
            .navigationTitle("Day 31")
        }
    }
}

#Preview { ContentView() }
