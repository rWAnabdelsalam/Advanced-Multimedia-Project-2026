import SwiftUI

/// Screen 2 (like the web's Processing.jsx): how the photo was read, or a request to retake it.
///
/// The web version shows OpenCV cleaning stages before Tesseract. On iPhone, Apple's Vision reads the
/// photo directly (it handles grain, contrast and shadows itself), so instead we show every row we
/// read on the photo, plus the same measurements.
struct ProcessingView: View {
    let model: AppModel

    var body: some View {
        Group {
            if let analysis = model.analysis {
                if analysis.quality.isOK {
                    content(analysis)
                } else {
                    RetakeCard(quality: analysis.quality) { model.startOver() }
                }
            }
        }
        .navigationTitle(Text(verbatim: "Lab Fahmi"))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { AppToolbar(model: model) }
    }

    private func content(_ analysis: Analysis) -> some View {
        let matched = Set(analysis.report.markers.compactMap(\.sourceLine))
        return ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("processing.title").font(.title.bold()).accessibilityAddTraits(.isHeader)
                    Text("processing.subtitle").foregroundStyle(.secondary)
                }

                PhotoWithBoxes(
                    photo: analysis.photo,
                    boxes: analysis.lines.map { ($0.boundingBox, matched.contains($0.index)) }
                )
                .clipShape(.rect(cornerRadius: 12))
                .accessibilityLabel(Text("processing.photo.label"))

                Label("processing.legend", systemImage: "square.dashed")
                    .font(.footnote)
                    .foregroundStyle(.secondary)

                LazyVGrid(columns: [GridItem(.adaptive(minimum: 140))], spacing: 12) {
                    stat("processing.tilt", String(format: "%.2f°", abs(analysis.tiltDegrees)))
                    stat("processing.sharpness", "\(Int(analysis.quality.sharpness.rounded()))")
                    stat("processing.brightness", "\(Int(analysis.quality.brightness.rounded()))")
                    stat("processing.found", "\(analysis.report.markers.count)")
                }

                VStack(spacing: 12) {
                    Button { model.path.append(.results) } label: {
                        Label("processing.next", systemImage: "arrow.forward").frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .accessibilityIdentifier("processing.next")
                    Button { model.startOver() } label: {
                        Label("common.newPhoto", systemImage: "arrow.counterclockwise").frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.bordered)
                }
                .controlSize(.large)
            }
            .padding(20)
            .frame(maxWidth: 700)
            .frame(maxWidth: .infinity)
        }
    }

    private func stat(_ title: LocalizedStringKey, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title).font(.caption).foregroundStyle(.secondary)
            Text(verbatim: value).font(.title2.weight(.semibold)).monospacedDigit()
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.background.secondary, in: .rect(cornerRadius: 12))
        .accessibilityElement(children: .combine)
    }
}

/// The photo with a box around each row of text. Highlighted boxes are rows we turned into results.
struct PhotoWithBoxes: View {
    let photo: UIImage
    let boxes: [(CGRect, Bool)]

    var body: some View {
        Image(uiImage: photo)
            .resizable()
            .scaledToFit()
            .overlay {
                GeometryReader { geometry in
                    ForEach(boxes.indices, id: \.self) { index in
                        let (box, highlighted) = boxes[index]
                        Rectangle()
                            .stroke(highlighted ? Theme.primary : Color.gray.opacity(0.6), lineWidth: highlighted ? 2 : 1)
                            .background(highlighted ? Theme.primary.opacity(0.12) : .clear)
                            .frame(width: box.width * geometry.size.width, height: box.height * geometry.size.height)
                            .position(x: box.midX * geometry.size.width, y: box.midY * geometry.size.height)
                    }
                }
                // Boxes follow the photo, not the reading direction of the interface.
                .environment(\.layoutDirection, .leftToRight)
            }
            .accessibilityElement()
    }
}

/// Shown when the quality check rejects the photo: what is wrong and how to fix it (the web's RetakeCard).
struct RetakeCard: View {
    let quality: PhotoQuality
    let onRetake: () -> Void

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                Image(systemName: "camera.badge.ellipsis")
                    .font(.largeTitle)
                    .foregroundStyle(Theme.abnormal)
                    .accessibilityHidden(true)
                Text("retake.title").font(.title.bold()).accessibilityAddTraits(.isHeader)
                ForEach(quality.problems, id: \.self) { problem in
                    Label(message(for: problem), systemImage: "exclamationmark.circle")
                }
                Text("retake.measures \(Int(quality.sharpness.rounded())) \(Int(quality.brightness.rounded())) \(quality.width) \(quality.height)")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                Button(action: onRetake) {
                    Label("retake.button", systemImage: "arrow.counterclockwise")
                }
                .buttonStyle(.borderedProminent)
                .controlSize(.large)
            }
            .padding(20)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private func message(for problem: PhotoQuality.Problem) -> LocalizedStringKey {
        switch problem {
        case .small: "quality.small"
        case .blurry: "quality.blurry"
        case .dark: "quality.dark"
        case .bright: "quality.bright"
        }
    }
}
