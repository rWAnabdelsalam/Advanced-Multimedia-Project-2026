import SwiftUI

/// Tabs, one per test group (CBC, Liver...). A red count shows results needing attention (the web's PanelTabs).
struct PanelTabs: View {
    let panels: [PanelGroup]
    @Binding var active: String?
    let photo: UIImage
    let onConfirm: (String, Double) -> Void
    @AppStorage(AppLanguage.storageKey) private var language: AppLanguage = .arabic

    var body: some View {
        let current = panels.first { $0.id == active } ?? panels[0]
        VStack(alignment: .leading, spacing: 10) {
            // Wraps onto more lines like the web's tabs, so every group stays visible in Arabic and English.
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 150), spacing: 8)], spacing: 8) {
                Group {
                    ForEach(panels) { panel in
                        let flagged = panel.markers.filter { $0.status != .normal }.count
                        let selected = panel.id == current.id
                        Button { active = panel.id } label: {
                            HStack(spacing: 6) {
                                Text(verbatim: language == .arabic ? panel.ar : panel.en)
                                if flagged > 0 {
                                    Text(verbatim: "\(flagged)")
                                        .font(.caption.bold())
                                        .padding(.horizontal, 6)
                                        .background(selected ? Color.white : Theme.abnormal, in: .capsule)
                                        .foregroundStyle(selected ? Theme.abnormal : .white)
                                        .accessibilityLabel(Text("tabs.flagged \(flagged)"))
                                }
                            }
                            .font(.subheadline)
                            .lineLimit(1)
                            .minimumScaleFactor(0.8)
                            .frame(maxWidth: .infinity)
                            .padding(.horizontal, 14)
                            .padding(.vertical, 8)
                            .background(selected ? Theme.primary : Color.clear, in: .capsule)
                            .overlay(Capsule().strokeBorder(selected ? Theme.primary : Color.secondary.opacity(0.3)))
                            .foregroundStyle(selected ? Color.white : Color.primary)
                        }
                        .buttonStyle(.plain)
                        .accessibilityAddTraits(selected ? [.isSelected, .isButton] : .isButton)
                        .accessibilityIdentifier("tab.\(panel.id)")
                    }
                }
            }
            Text(verbatim: language == .arabic ? current.en : current.ar)
                .font(.caption)
                .foregroundStyle(.secondary)

            if current.markers.isEmpty {
                Text("tabs.noNumbers")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .padding()
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(.background.secondary, in: .rect(cornerRadius: 16))
            }
            ForEach(current.markers) { marker in
                MarkerCard(marker: marker, photo: photo, onConfirm: onConfirm)
            }
        }
    }
}

/// One card per test: names, value, status, range bar, a plain sentence about the result,
/// the team's Arabic explanation and "What is this test?" (the web's MarkerCard).
struct MarkerCard: View {
    let marker: MarkerResult
    let photo: UIImage
    let onConfirm: (String, Double) -> Void
    @AppStorage(AppLanguage.storageKey) private var language: AppLanguage = .arabic
    @State private var showSource = false

    var body: some View {
        let tone = Theme.tone(of: marker)
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(verbatim: language == .arabic ? marker.nameAR : marker.nameEN).font(.headline)
                    Text(verbatim: language == .arabic ? marker.nameEN : marker.nameAR)
                        .font(.caption).foregroundStyle(.secondary)
                }
                Spacer(minLength: 8)
                // Numbers and units always read left to right.
                HStack(alignment: .firstTextBaseline, spacing: 4) {
                    Text(verbatim: marker.qualifier + Theme.number(marker.value)).font(.title2.weight(.semibold))
                    Text(verbatim: marker.unit).font(.caption).foregroundStyle(.secondary)
                }
                .environment(\.layoutDirection, .leftToRight)
            }

            Label(Theme.statusLabel(of: marker), systemImage: Theme.statusIcon(of: marker))
                .font(.caption.weight(.medium))
                .padding(.horizontal, 10)
                .padding(.vertical, 4)
                .background(tone.color.opacity(0.12), in: .capsule)
                .foregroundStyle(tone.color)

            RangeBar(value: marker.value, low: marker.low, high: marker.high, tone: tone)

            if marker.uncertain {
                Label("card.check", systemImage: "exclamationmark.triangle")
                    .font(.caption.weight(.medium))
                    .foregroundStyle(Theme.edge)
                    .accessibilityIdentifier("check.\(marker.marker)")
            }

            Text(verdict).font(.subheadline.weight(.medium))

            if language == .arabic && (marker.status != .normal || marker.nearEdge || marker.checkValue) {
                Text(verbatim: marker.textAR).font(.subheadline)
            }

            let about = language == .arabic ? marker.aboutAR : marker.aboutEN
            if !about.isEmpty {
                Label {
                    (Text("card.about").bold().foregroundStyle(Theme.primary) + Text(verbatim: " " + about))
                        .font(.subheadline)
                } icon: {
                    Image(systemName: "info.circle").foregroundStyle(Theme.primary)
                }
                .padding(12)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Theme.primary.opacity(0.06), in: .rect(cornerRadius: 12))
            }

            if let box = marker.box {
                Button {
                    showSource.toggle()
                } label: {
                    Label(showSource ? "card.hideSource" : "card.showSource", systemImage: "eye")
                        .font(.caption)
                }
                .accessibilityIdentifier("source.\(marker.marker)")
                if showSource { SourceView(photo: photo, box: box) }
            }

            if marker.uncertain { ConfirmValue(marker: marker, onConfirm: onConfirm) }
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.background.secondary, in: .rect(cornerRadius: 16))
        .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(tone == .normal ? Color.clear : tone.color.opacity(0.35)))
    }

    private var verdict: LocalizedStringKey {
        // Left-to-right isolate, so "13.5 – 17.5 g/dL" isn't scrambled inside an Arabic sentence.
        let range = "\u{2066}" + Theme.rangeText(low: marker.low, high: marker.high) + " " + marker.unit + "\u{2069}"
        switch marker.status {
        case .low: return "verdict.low \(range)"
        case .high: return "verdict.high \(range)"
        case .normal: return "verdict.normal \(range)"
        }
    }
}

/// Red "low" zone, green "normal" zone, red "high" zone, and a dot for the value (the web's RangeBar).
struct RangeBar: View {
    let value: Double
    let low: Double?
    let high: Double?
    let tone: Theme.Tone

    /// The low zone covers 0-20% of the bar and the high zone 80-100%.
    static let lowEnd = 0.20, highStart = 0.80

    /// Dot position, 0.02...0.98. Same math as the web version.
    static func position(_ value: Double, low: Double?, high: Double?) -> Double {
        let lowEnd = low == nil ? 0 : Self.lowEnd
        let highStart = high == nil ? 1 : Self.highStart
        let lo = low ?? 0
        let hi = high ?? lo * 2  // no upper limit: show up to twice the lower limit
        let span = hi - lo == 0 ? 1 : hi - lo
        let position: Double
        if value < lo {
            position = lowEnd - Self.lowEnd * (lo - value) / span
        } else if value > hi {
            position = highStart + 0.2 * (value - hi) / span
        } else {
            position = lowEnd + (highStart - lowEnd) * (value - lo) / span
        }
        return min(0.98, max(0.02, position))
    }

    var body: some View {
        let left = low == nil ? 0 : Self.lowEnd
        let right = high == nil ? 1 : Self.highStart
        VStack(spacing: 4) {
            GeometryReader { geometry in
                let width = geometry.size.width
                ZStack(alignment: .leading) {
                    Capsule().fill(Theme.abnormal.opacity(0.2))
                    Rectangle().fill(Theme.normal.opacity(0.4))
                        .frame(width: (right - left) * width)
                        .offset(x: left * width)
                    Circle()
                        .fill(tone.color)
                        .overlay(Circle().stroke(.white, lineWidth: 2))
                        .frame(width: 16, height: 16)
                        .shadow(radius: 1)
                        .offset(x: Self.position(value, low: low, high: high) * width - 8)
                }
                .frame(height: 10)
                .frame(maxHeight: .infinity)
            }
            .frame(height: 16)
            GeometryReader { geometry in
                ZStack(alignment: .leading) {
                    if let low {
                        Text(verbatim: Theme.number(low)).position(x: left * geometry.size.width, y: 8)
                    }
                    if let high {
                        Text(verbatim: Theme.number(high)).position(x: right * geometry.size.width, y: 8)
                    }
                }
                .font(.caption2)
                .foregroundStyle(.secondary)
            }
            .frame(height: 16)
        }
        // The bar is a number line, so it always runs left to right.
        .environment(\.layoutDirection, .leftToRight)
        .accessibilityHidden(true)
    }
}

/// The strip of the original page where a value was read, with a box around it (the web's SourceView).
struct SourceView: View {
    let photo: UIImage
    let box: CGRect

    var body: some View {
        if let cgImage = photo.cgImage {
            let pad = max(box.height * 3, 0.02)
            let top = max(0, box.minY - pad)
            let bottom = min(1, box.maxY + pad)
            let crop = CGRect(x: 0, y: top * CGFloat(cgImage.height), width: CGFloat(cgImage.width),
                              height: (bottom - top) * CGFloat(cgImage.height)).integral
            if let strip = cgImage.cropping(to: crop) {
                Image(decorative: strip, scale: 1)
                    .resizable()
                    .scaledToFit()
                    .overlay {
                        GeometryReader { geometry in
                            let fraction = bottom - top
                            Rectangle()
                                .stroke(Theme.edge, lineWidth: 2)
                                .background(Theme.edge.opacity(0.2))
                                .frame(width: box.width * geometry.size.width,
                                       height: box.height / fraction * geometry.size.height)
                                .position(x: box.midX * geometry.size.width,
                                          y: (box.midY - top) / fraction * geometry.size.height)
                        }
                        .environment(\.layoutDirection, .leftToRight)
                    }
                    .clipShape(.rect(cornerRadius: 8))
                    .accessibilityLabel(Text("card.source.label"))
            }
        }
    }
}

/// Asks the user to confirm ONE number we weren't sure about. We never guess it for them.
struct ConfirmValue: View {
    let marker: MarkerResult
    let onConfirm: (String, Double) -> Void
    @State private var text = ""

    var body: some View {
        let value = Double(text.replacingOccurrences(of: ",", with: "."))
        VStack(alignment: .leading, spacing: 8) {
            Text("confirm.prompt").font(.subheadline.weight(.medium))
            HStack(spacing: 8) {
                TextField(text: $text) { Text(verbatim: Theme.number(marker.value)) }
                    .keyboardType(.decimalPad)
                    .textFieldStyle(.roundedBorder)
                    .frame(maxWidth: 120)
                    .accessibilityLabel(Text("confirm.field"))
                Text(verbatim: marker.unit).font(.caption).foregroundStyle(.secondary)
                Button("confirm.button") {
                    if let value, value.isFinite { onConfirm(marker.marker, value) }
                }
                .buttonStyle(.borderedProminent)
                .disabled(value == nil || !(value?.isFinite ?? false))
            }
            .environment(\.layoutDirection, .leftToRight)
        }
        .padding(12)
        .background(Theme.edge.opacity(0.1), in: .rect(cornerRadius: 12))
        .onAppear { text = Theme.number(marker.value) }
    }
}
