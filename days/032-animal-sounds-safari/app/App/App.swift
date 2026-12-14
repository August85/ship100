import SwiftUI

// Animal Sounds Safari: Day 32 of Ship 100.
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
                Text("Animal Sounds Safari").font(.largeTitle.bold())
                Text("Tap animals to hear their name and sound, then play \"find the cow\". Made for 3-year-olds: no reading needed, no ads, no links out.").foregroundStyle(.secondary).multilineTextAlignment(.center)
            }
            .padding()
            .navigationTitle("Day 32")
        }
    }
}

#Preview { ContentView() }
