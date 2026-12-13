import SwiftUI
import UIKit

/// Full-screen timer for one standup, then the recap when everyone's spoken.
struct RunView: View {
    @EnvironmentObject var store: TeamStore
    @Environment(\.dismiss) private var dismiss
    @State var session: Session
    @State private var now = Date.now
    @State private var parkText = ""
    @State private var parking = false
    @State private var confirmEnd = false
    @State private var flash = false

    private let ticker = Timer.publish(every: 0.1, on: .main, in: .common).autoconnect()
    private let notify = UINotificationFeedbackGenerator()

    var body: some View {
        Group {
            if session.isFinished {
                SummaryView(session: session, now: now) { dismiss() }
            } else {
                timer
            }
        }
        .onReceive(ticker) { t in
            now = t
            for cue in session.tick(at: t) { play(cue) }
        }
        .onAppear {
            UIApplication.shared.isIdleTimerDisabled = true
            notify.prepare()
        }
        .onDisappear { UIApplication.shared.isIdleTimerDisabled = false }
    }

    // MARK: Timer screen

    private var phaseColor: Color {
        switch session.phase(at: now) {
        case .talking: .talking
        case .wrapUp: .wrapUp
        case .over: .over
        }
    }

    private var timer: some View {
        VStack(spacing: 0) {
            HStack {
                Button { confirmEnd = true } label: {
                    Image(systemName: "xmark").font(.body.weight(.semibold)).frame(width: 44, height: 44)
                }
                .accessibilityLabel("End standup")
                Spacer()
                VStack(spacing: 0) {
                    Text("\(session.position) of \(session.turns.count)").font(.subheadline.weight(.semibold))
                    Text(Clock.format(session.meetingTime(at: now)) + " total")
                        .font(.caption.monospacedDigit()).foregroundStyle(.secondary)
                }
                .accessibilityElement(children: .combine)
                Spacer()
                Button { parking = true } label: {
                    Image(systemName: "car.side")
                        .font(.body.weight(.semibold))
                        .frame(width: 44, height: 44)
                        .overlay(alignment: .topTrailing) {
                            if !store.openParking.isEmpty {
                                Text("\(store.openParking.count)")
                                    .font(.caption2.bold()).foregroundStyle(.white)
                                    .padding(4).background(Circle().fill(Color.brand))
                                    .offset(x: 2, y: 2)
                            }
                        }
                }
                .accessibilityLabel("Parking lot, \(store.openParking.count) topics")
                .accessibilityIdentifier("park")
            }
            .padding(.horizontal, 8)

            Spacer(minLength: 12)

            ring
                .padding(.horizontal, 40)
                .onTapGesture(count: 2) { advance() }

            Spacer(minLength: 12)

            Group {
                if let up = session.upNext {
                    Text("Up next: ").foregroundStyle(.secondary) + Text(up.name).bold()
                } else {
                    Text("Last one").foregroundStyle(.secondary)
                }
            }
            .font(.title3)
            .padding(.bottom, 20)

            HStack(spacing: 12) {
                Button {
                    session.isPaused ? session.resume(at: .now) : session.pause(at: .now)
                } label: {
                    Image(systemName: session.isPaused ? "play.fill" : "pause.fill")
                        .font(.title2).frame(width: 64, height: 64)
                }
                .buttonStyle(.bordered).buttonBorderShape(.circle)
                .tint(phaseColor)
                .accessibilityLabel(session.isPaused ? "Resume" : "Pause")

                Button(action: advance) {
                    Text(session.upNext == nil ? "Finish" : "Next")
                        .font(.title2.bold())
                        .frame(maxWidth: .infinity, minHeight: 64)
                }
                .buttonStyle(.borderedProminent)
                .buttonBorderShape(.capsule)
                .tint(phaseColor)
                .accessibilityIdentifier("next")

                Button {
                    withAnimation { session.later(at: .now) }
                } label: {
                    Image(systemName: "arrow.uturn.down").font(.title2).frame(width: 64, height: 64)
                }
                .buttonStyle(.bordered).buttonBorderShape(.circle)
                .tint(phaseColor)
                .disabled(session.upNext == nil)
                .accessibilityLabel("Not ready, go later")
            }
            .padding(.horizontal, 20)
            .padding(.bottom, 12)
        }
        .background(phaseColor.opacity(flash ? 0.28 : 0.06).ignoresSafeArea())
        .animation(.easeInOut(duration: 0.3), value: session.phase(at: now))
        .sheet(isPresented: $parking) { parkSheet }
        .confirmationDialog("End standup now?", isPresented: $confirmEnd, titleVisibility: .visible) {
            Button("Show recap") { session.end(at: .now) }
            Button("Discard", role: .destructive) { dismiss() }
        } message: {
            Text("People who haven't spoken yet will be marked as skipped.")
        }
    }

    private var ring: some View {
        let p = session.progress(at: now)
        let left = session.remaining(at: now)
        return ZStack {
            Circle().stroke(phaseColor.opacity(0.15), lineWidth: 22)
            Circle()
                .trim(from: 0, to: 1 - p)
                .stroke(phaseColor, style: StrokeStyle(lineWidth: 22, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .animation(.linear(duration: 0.1), value: p)
            VStack(spacing: 6) {
                Text(session.current?.name ?? "")
                    .font(.system(size: 40, weight: .bold, design: .rounded))
                    .lineLimit(1).minimumScaleFactor(0.4)
                    .accessibilityIdentifier("speaker")
                Text(Clock.countdown(left))
                    .font(.system(size: 64, weight: .semibold, design: .rounded).monospacedDigit())
                    .foregroundStyle(left <= 0 ? Color.over : .primary)
                    .contentTransition(.numericText())
                Text(session.isPaused ? "Paused" : phaseLabel)
                    .font(.headline)
                    .foregroundStyle(session.isPaused ? .secondary : phaseColor)
            }
            .padding(36)
        }
        .aspectRatio(1, contentMode: .fit)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(session.current?.name ?? ""), \(Clock.countdown(left)) \(left > 0 ? "left" : "over")")
        .accessibilityHint("Double-tap the Next button when they're done")
    }

    private var phaseLabel: String {
        switch session.phase(at: now) {
        case .talking: "Talking"
        case .wrapUp: "Wrap it up"
        case .over: "Over time"
        }
    }

    private func advance() {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        withAnimation { session.next(at: .now) }
    }

    private func play(_ cue: Cue) {
        switch cue {
        case .nudge: notify.notificationOccurred(.warning)
        case .timeUp: notify.notificationOccurred(.error)
        }
        withAnimation(.easeOut(duration: 0.15)) { flash = true }
        withAnimation(.easeIn(duration: 0.6).delay(0.15)) { flash = false }
    }

    // MARK: Parking lot quick add

    private var parkSheet: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("What should wait until after?", text: $parkText, axis: .vertical)
                        .lineLimit(1...4)
                        .accessibilityIdentifier("parkText")
                } footer: {
                    if let who = session.current?.name { Text("Raised by \(who). The timer keeps running.") }
                }
                if !store.openParking.isEmpty {
                    Section("Already parked") {
                        ForEach(store.openParking) { ParkingRow(item: $0) }
                    }
                }
            }
            .navigationTitle("Park a topic")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { parkText = ""; parking = false }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Park") {
                        store.park(parkText, by: session.current?.name)
                        parkText = ""
                        parking = false
                    }
                    .disabled(parkText.trimmingCharacters(in: .whitespaces).isEmpty)
                    .accessibilityIdentifier("parkSave")
                }
            }
        }
        .presentationDetents([.medium, .large])
    }
}

struct ParkingRow: View {
    let item: ParkingItem
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(item.text).strikethrough(item.done)
            if let by = item.raisedBy {
                Text(by).font(.caption).foregroundStyle(.secondary)
            }
        }
        .foregroundStyle(item.done ? .secondary : .primary)
    }
}
