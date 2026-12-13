import SwiftUI

// Standup Timer: Day 31 of Ship 100.
@main
struct Ship100App: App {
    @StateObject private var store = TeamStore()
    var body: some Scene {
        WindowGroup {
            HomeView()
                .environmentObject(store)
                .tint(.brand)
        }
    }
}

extension Color {
    static let brand = Color(red: 0.93, green: 0.33, blue: 0.30)
    static let talking = Color(red: 0.16, green: 0.65, blue: 0.45)
    static let wrapUp = Color.orange
    static let over = Color(red: 0.86, green: 0.15, blue: 0.27)
}

struct Member: Identifiable, Codable, Hashable {
    var id = UUID()
    var name: String
    var here = true
}

struct ParkingItem: Identifiable, Codable, Hashable {
    var id = UUID()
    var text: String
    var raisedBy: String?
    var done = false
    var added = Date()
}

/// Everything the app remembers between standups, kept in UserDefaults on this phone only.
final class TeamStore: ObservableObject {
    @Published var members: [Member] = [] { didSet { save() } }
    @Published var parking: [ParkingItem] = [] { didSet { save() } }
    @Published var turnLength: Int = 90 { didSet { save() } }
    @Published var lastFirst: String? { didSet { save() } }

    private struct Saved: Codable {
        var members: [Member]
        var parking: [ParkingItem]
        var turnLength: Int
        var lastFirst: String?
    }

    private let key = "standup.v1"
    private var loading = false

    init() {
        let args = ProcessInfo.processInfo.arguments
        if args.contains("-reset") { UserDefaults.standard.removeObject(forKey: key) }
        loading = true
        if let data = UserDefaults.standard.data(forKey: key),
           let s = try? JSONDecoder().decode(Saved.self, from: data) {
            members = s.members; parking = s.parking; turnLength = s.turnLength; lastFirst = s.lastFirst
        }
        if args.contains("-demo") { loadDemo() }
        loading = false
    }

    private func save() {
        guard !loading else { return }
        let s = Saved(members: members, parking: parking, turnLength: turnLength, lastFirst: lastFirst)
        if let data = try? JSONEncoder().encode(s) { UserDefaults.standard.set(data, forKey: key) }
    }

    var hereNames: [String] { members.filter(\.here).map(\.name) }
    var openParking: [ParkingItem] { parking.filter { !$0.done } }

    func add(_ name: String) {
        let n = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !n.isEmpty, !members.contains(where: { $0.name.caseInsensitiveCompare(n) == .orderedSame }) else { return }
        members.append(Member(name: n))
    }

    func park(_ text: String, by: String?) {
        let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty else { return }
        parking.append(ParkingItem(text: t, raisedBy: by))
    }

    /// Screenshot data: a made-up team. Never real people.
    private func loadDemo() {
        members = ["Priya", "Marcus", "Lena", "Tomás", "Wei", "Sam"].map { Member(name: $0) }
        members[4].here = false
        parking = [
            ParkingItem(text: "Flaky checkout e2e test: who owns it?", raisedBy: "Marcus"),
            ParkingItem(text: "Move retro to Thursday", raisedBy: "Lena"),
        ]
        turnLength = 90
    }
}

extension Session {
    /// Identity wrapper so a session can drive `fullScreenCover(item:)`.
    struct Box: Identifiable { let id = UUID(); let session: Session; init(_ s: Session) { session = s } }
}

struct HomeView: View {
    @EnvironmentObject var store: TeamStore
    @State private var newName = ""
    @State private var running: Session.Box?
    @FocusState private var nameFocused: Bool

    private let lengths = [60, 90, 120, 180]

    var body: some View {
        NavigationStack {
            List {
                Section {
                    ForEach($store.members) { $m in
                        Button {
                            m.here.toggle()
                        } label: {
                            HStack(spacing: 12) {
                                Image(systemName: m.here ? "checkmark.circle.fill" : "circle")
                                    .font(.title3)
                                    .foregroundStyle(m.here ? Color.brand : Color.secondary)
                                Text(m.name)
                                    .foregroundStyle(m.here ? .primary : .secondary)
                                    .strikethrough(!m.here, color: .secondary)
                                Spacer()
                                if !m.here { Text("Out today").font(.caption).foregroundStyle(.secondary) }
                            }
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel("\(m.name), \(m.here ? "here" : "out today")")
                        .accessibilityHint("Double-tap to toggle")
                    }
                    .onDelete { store.members.remove(atOffsets: $0) }
                    .onMove { store.members.move(fromOffsets: $0, toOffset: $1) }

                    HStack {
                        Image(systemName: "plus.circle.fill").font(.title3).foregroundStyle(.secondary)
                        TextField("Add a name", text: $newName)
                            .focused($nameFocused)
                            .submitLabel(.done)
                            .textInputAutocapitalization(.words)
                            .autocorrectionDisabled()
                            .onSubmit { addName(keepFocus: true) }
                            .accessibilityIdentifier("addName")
                    }
                } header: {
                    Text("Team")
                } footer: {
                    if store.members.isEmpty {
                        Text("Add everyone who usually comes to standup. Tap a name to mark them out for today.")
                    } else {
                        Text("Tap a name to mark them out today. Swipe to remove.")
                    }
                }

                Section("Time each") {
                    Picker("Time each", selection: $store.turnLength) {
                        ForEach(lengths, id: \.self) { s in Text(Clock.format(TimeInterval(s))).tag(s) }
                    }
                    .pickerStyle(.segmented)
                    .accessibilityIdentifier("turnLength")
                    Label("A buzz at 0:15 left, another when time's up", systemImage: "iphone.radiowaves.left.and.right")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }

                Section {
                    NavigationLink {
                        ParkingLotView()
                    } label: {
                        HStack {
                            Label("Parking lot", systemImage: "car.side")
                            Spacer()
                            if !store.openParking.isEmpty {
                                Text("\(store.openParking.count)")
                                    .font(.subheadline.monospacedDigit())
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                } footer: {
                    Text("Topics to pick up after standup, with whoever raised them.")
                }
            }
            .navigationTitle("Standup")
            .toolbar {
                if !store.members.isEmpty { EditButton() }
            }
            .safeAreaInset(edge: .bottom) {
                startButton
            }
            .fullScreenCover(item: $running) { box in
                RunView(session: box.session)
            }
            .onAppear(perform: openDemoScreen)
        }
    }

    private var startButton: some View {
        let count = store.hereNames.count
        return Button(action: start) {
            Label(count == 0 ? "Add your team to start" : "Shuffle & start · \(count) \(count == 1 ? "person" : "people")",
                  systemImage: "shuffle")
                .font(.headline)
                .frame(maxWidth: .infinity, minHeight: 34)
        }
        .buttonStyle(.borderedProminent)
        .controlSize(.large)
        .disabled(count == 0)
        .padding(.horizontal)
        .padding(.vertical, 8)
        .background(.bar)
        .accessibilityIdentifier("start")
    }

    private func addName(keepFocus: Bool) {
        store.add(newName)
        newName = ""
        nameFocused = keepFocus
    }

    private func start() {
        if !newName.isEmpty { addName(keepFocus: false) }
        nameFocused = false
        var rng = SystemRandomNumberGenerator()
        let order = Session.shuffledOrder(store.hereNames, avoidFirst: store.lastFirst, using: &rng)
        store.lastFirst = order.first
        running = Session.Box(Session(names: order, turnLength: TimeInterval(store.turnLength)))
    }

    /// Screenshot helper: `-demoRun 2:80` opens the run screen on the 3rd speaker, 80 s into their turn.
    /// A speaker index past the end opens the summary.
    private func openDemoScreen() {
        let args = ProcessInfo.processInfo.arguments
        guard running == nil, let i = args.firstIndex(of: "-demoRun"), i + 1 < args.count else { return }
        let parts = args[i + 1].split(separator: ":").compactMap { Double($0) }
        let who = Int(parts.first ?? 0), secs = parts.count > 1 ? parts[1] : 30
        var rng = SplitMix64(seed: 7)
        let order = Session.shuffledOrder(store.hereNames, avoidFirst: nil, using: &rng)
        let spoken: [TimeInterval] = [72, 104, 88, 61, 95]
        let done = min(who, order.count)
        let before = (0..<done).reduce(0.0) { $0 + spoken[$1 % spoken.count] }
        let base = Date.now.addingTimeInterval(-before - (who < order.count ? secs : 0))
        var s = Session(names: order, turnLength: TimeInterval(store.turnLength), now: base)
        var t = base
        for k in 0..<done {
            t = t.addingTimeInterval(spoken[k % spoken.count])
            s.next(at: t)
        }
        running = Session.Box(s)
    }
}
