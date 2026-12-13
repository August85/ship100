import SwiftUI

/// Recap after the last speaker: who spoke how long, and what got parked.
struct SummaryView: View {
    @EnvironmentObject var store: TeamStore
    let session: Session
    let now: Date
    let close: () -> Void

    private var longest: TimeInterval { max(session.turnLength, session.turns.map(\.spoken).max() ?? 0) }
    private var overCount: Int { session.turns.filter { $0.spoken > session.turnLength }.count }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    HStack(alignment: .firstTextBaseline) {
                        VStack(alignment: .leading) {
                            Text(Clock.format(session.meetingTime(at: now)))
                                .font(.system(size: 44, weight: .bold, design: .rounded).monospacedDigit())
                            Text("for \(session.turns.filter(\.done).count) people")
                                .foregroundStyle(.secondary)
                        }
                        Spacer()
                        Text(overCount == 0 ? "Everyone on time" : "\(overCount) ran over")
                            .font(.subheadline.weight(.semibold))
                            .padding(.horizontal, 10).padding(.vertical, 4)
                            .background(Capsule().fill((overCount == 0 ? Color.talking : Color.over).opacity(0.15)))
                            .foregroundStyle(overCount == 0 ? Color.talking : Color.over)
                    }
                    .accessibilityElement(children: .combine)
                }

                Section("Turns") {
                    ForEach(Array(session.turns.enumerated()), id: \.offset) { _, t in
                        turnRow(t)
                    }
                }

                Section {
                    if store.parking.isEmpty {
                        Text("Nothing parked today.").foregroundStyle(.secondary)
                    }
                    ForEach($store.parking) { $item in
                        Button { item.done.toggle() } label: {
                            HStack(spacing: 12) {
                                Image(systemName: item.done ? "checkmark.circle.fill" : "circle")
                                    .foregroundStyle(item.done ? Color.talking : Color.secondary)
                                ParkingRow(item: item)
                            }
                        }
                        .buttonStyle(.plain)
                    }
                } header: {
                    Text("Parking lot")
                } footer: {
                    if !store.parking.isEmpty { Text("Tick topics off once they're sorted. Open ones carry over to tomorrow.") }
                }
            }
            .navigationTitle("Standup done")
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done", action: close).accessibilityIdentifier("done")
                }
                ToolbarItem(placement: .primaryAction) {
                    ShareLink(item: summaryText(turns: session.turns, parking: store.parking,
                                                meeting: session.meetingTime(at: now), turnLength: session.turnLength)) {
                        Image(systemName: "square.and.arrow.up")
                    }
                    .accessibilityLabel("Share recap")
                }
            }
        }
    }

    private func turnRow(_ t: Turn) -> some View {
        let over = t.spoken > session.turnLength
        return VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(t.name).font(.body.weight(.medium))
                Spacer()
                Text(t.done ? Clock.format(t.spoken) : "skipped")
                    .font(.body.monospacedDigit())
                    .foregroundStyle(over ? Color.over : .secondary)
            }
            GeometryReader { g in
                let w = g.size.width
                let mark = w * session.turnLength / longest
                ZStack(alignment: .leading) {
                    Capsule().fill(Color.secondary.opacity(0.12))
                    Capsule()
                        .fill(over ? Color.over : Color.talking)
                        .frame(width: max(4, w * min(1, t.spoken / longest)))
                    Rectangle().fill(Color.primary.opacity(0.35))
                        .frame(width: 2, height: 14)
                        .offset(x: mark - 1)
                }
            }
            .frame(height: 8)
            .accessibilityHidden(true)
        }
        .padding(.vertical, 2)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(t.name), \(t.done ? Clock.format(t.spoken) : "skipped")\(over ? ", over time" : "")")
    }
}

struct ParkingLotView: View {
    @EnvironmentObject var store: TeamStore
    @State private var text = ""

    var body: some View {
        List {
            Section {
                HStack {
                    TextField("Add a topic", text: $text)
                        .onSubmit(add)
                    Button("Add", action: add).disabled(text.trimmingCharacters(in: .whitespaces).isEmpty)
                }
            }
            Section {
                if store.parking.isEmpty {
                    Text("Nothing parked. During standup, tap the car to park a topic for after.")
                        .foregroundStyle(.secondary)
                }
                ForEach($store.parking) { $item in
                    Button { item.done.toggle() } label: {
                        HStack(spacing: 12) {
                            Image(systemName: item.done ? "checkmark.circle.fill" : "circle")
                                .foregroundStyle(item.done ? Color.talking : Color.secondary)
                            ParkingRow(item: item)
                        }
                    }
                    .buttonStyle(.plain)
                }
                .onDelete { store.parking.remove(atOffsets: $0) }
            }
        }
        .navigationTitle("Parking lot")
        .toolbar {
            if store.parking.contains(where: \.done) {
                Button("Clear done") { store.parking.removeAll(where: \.done) }
            }
        }
    }

    private func add() {
        store.park(text, by: nil)
        text = ""
    }
}
