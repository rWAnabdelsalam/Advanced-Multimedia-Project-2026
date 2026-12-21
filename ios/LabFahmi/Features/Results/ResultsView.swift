import SwiftUI

/// Screen 3 (like the web's Results.jsx): summary, one tab per test group, unknown tests,
/// questions for the doctor and the disclaimer.
struct ResultsView: View {
    let model: AppModel
    @AppStorage(AppLanguage.storageKey) private var language: AppLanguage = .arabic
    @State private var speech = SpeechService()
    @State private var activePanel: String?

    var body: some View {
        Group {
            if let analysis = model.analysis {
                content(analysis)
            }
        }
        .navigationTitle(Text(verbatim: "Lab Fahmi"))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { AppToolbar(model: model) }
        .onDisappear { speech.stop() }
    }

    private func content(_ analysis: Analysis) -> some View {
        let report = analysis.report
        return ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                summaryCard(report)

                if report.panels.isEmpty {
                    card { Text("results.nothingFound") }
                } else {
                    PanelTabs(panels: report.panels, active: $activePanel, photo: analysis.photo) { marker, value in
                        model.confirm(marker, value: value)
                    }
                }

                if !report.unknown.isEmpty { unknownSection(report.unknown) }

                card {
                    VStack(alignment: .leading, spacing: 10) {
                        Label("results.doctorQuestions", systemImage: "questionmark.bubble").font(.headline)
                        // The questions are written in Egyptian Arabic, as in the web version.
                        ForEach(Array(report.questionsAR.enumerated()), id: \.offset) { index, question in
                            Text(verbatim: "\(index + 1). \(question)")
                                .font(.subheadline)
                                .environment(\.layoutDirection, .rightToLeft)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                    }
                }

                Disclaimer()

                VStack(spacing: 12) {
                    Button { model.path.removeLast() } label: {
                        Label("results.howWeRead", systemImage: "arrow.backward").frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.bordered)
                    Button { model.startOver() } label: {
                        Text("results.another").frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                }
                .controlSize(.large)
            }
            .padding(20)
            .frame(maxWidth: 700)
            .frame(maxWidth: .infinity)
        }
    }

    private func summaryCard(_ report: LabReport) -> some View {
        let total = report.markers.count, groups = report.panels.count
        return card {
            VStack(alignment: .leading, spacing: 10) {
                Text(groups == 1 ? "results.readCount.one \(total)" : "results.readCount \(total) \(groups)")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                Group {
                    if language == .arabic {
                        Text(verbatim: report.summaryAR)
                    } else {
                        switch report.attentionCount {
                        case 0: Text("summary.en.none")
                        case 1: Text("summary.en.one")
                        default: Text("summary.en.some \(report.attentionCount)")
                        }
                    }
                }
                .font(.title2.weight(.semibold))
                .foregroundStyle(report.attentionCount > 0 ? Theme.abnormal : Theme.normal)
                .accessibilityAddTraits(.isHeader)
                Text("results.hint")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)

                // Like the web: the spoken script without markdown symbols.
                SpeakButton(speech: speech,
                            script: report.spokenAR.replacingOccurrences(of: "[•*#_>`]", with: "", options: .regularExpression))

                if language == .arabic { QuickQuestions(items: report.quickAR) }
            }
        }
    }

    private func unknownSection(_ unknown: [UnknownTest]) -> some View {
        card {
            VStack(alignment: .leading, spacing: 10) {
                Label("results.unknown.title", systemImage: "questionmark.circle").font(.headline)
                ForEach(Array(unknown.enumerated()), id: \.offset) { _, test in
                    HStack {
                        Text(verbatim: test.name)
                        Spacer()
                        Text(verbatim: Theme.number(test.value)).monospacedDigit()
                    }
                    .font(.subheadline)
                    .environment(\.layoutDirection, .leftToRight)
                    Divider()
                }
                Group {
                    if language == .arabic {
                        Text(verbatim: KnowledgeBase.shared.template("unknown"))
                    } else {
                        Text("results.unknown.note")
                    }
                }
                .font(.subheadline)
                    .foregroundStyle(.secondary)
            }
        }
    }

    private func card(@ViewBuilder _ content: () -> some View) -> some View {
        content()
            .padding()
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(.background.secondary, in: .rect(cornerRadius: 16))
    }
}

/// Reads the spoken summary aloud with an on-device Arabic voice (play / stop, female / male).
struct SpeakButton: View {
    let speech: SpeechService
    let script: String

    var body: some View {
        HStack(spacing: 10) {
            Button {
                speech.isSpeaking ? speech.stop() : speech.speak(script, lexicon: KnowledgeBase.shared.speechLexicon)
            } label: {
                if speech.isPreparing {
                    Label { Text("speak.preparing") } icon: { ProgressView() }
                } else {
                    Label(speech.isSpeaking ? "speak.stop" : "speak.listen",
                          systemImage: speech.isSpeaking ? "stop.fill" : "speaker.wave.2.fill")
                }
            }
            .buttonStyle(.bordered)
            .accessibilityIdentifier("speak")

            Picker(selection: Binding(get: { speech.voice }, set: { speech.voice = $0 })) {
                Text("speak.female").tag(SpeechService.Voice.female)
                Text("speak.male").tag(SpeechService.Voice.male)
            } label: {
                Text("speak.voice")
            }
            .disabled(speech.isSpeaking)
        }
    }
}

/// Up to three one-tap questions about this report, each with a ready answer (no typing, no chat).
struct QuickQuestions: View {
    let items: [QuickQuestion]
    @State private var open: Int?

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            ForEach(Array(items.enumerated()), id: \.offset) { index, item in
                Button {
                    open = open == index ? nil : index
                } label: {
                    Text(verbatim: item.question)
                        .font(.subheadline)
                        .multilineTextAlignment(.leading)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 8)
                        .background(open == index ? Theme.primary.opacity(0.12) : .clear, in: .capsule)
                        .overlay(Capsule().strokeBorder(open == index ? Theme.primary : Color.secondary.opacity(0.4)))
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(open == index ? .isSelected : [])
                .accessibilityIdentifier("quick.\(index)")
                if open == index {
                    Text(verbatim: item.answer)
                        .font(.subheadline)
                        .padding(12)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(Theme.primary.opacity(0.06), in: .rect(cornerRadius: 12))
                }
            }
        }
    }
}

/// The reminder at the end of every results screen.
struct Disclaimer: View {
    @AppStorage(AppLanguage.storageKey) private var language: AppLanguage = .arabic

    var body: some View {
        Label {
            Group {
                if language == .arabic {
                    Text(verbatim: KnowledgeBase.shared.template("disclaimer"))
                } else {
                    Text("disclaimer")
                }
            }
            .font(.subheadline.weight(.medium))
        } icon: {
            Image(systemName: "stethoscope").foregroundStyle(.secondary)
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.primary.opacity(0.05), in: .rect(cornerRadius: 16))
    }
}
