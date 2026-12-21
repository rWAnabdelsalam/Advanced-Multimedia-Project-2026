import SwiftUI

/// How Lab Fahmi works, where the data comes from, and privacy (the web's About.jsx, adapted to iPhone).
struct AboutView: View {
    let model: AppModel

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                VStack(alignment: .leading, spacing: 8) {
                    Text("about.title").font(.largeTitle.bold()).accessibilityAddTraits(.isHeader)
                    Text("about.subtitle").foregroundStyle(.secondary)
                }

                VStack(alignment: .leading, spacing: 14) {
                    step("camera", "about.step1.title", "about.step1.text")
                    step("text.viewfinder", "about.step2.title", "about.step2.text")
                    step("list.bullet.clipboard", "about.step3.title", "about.step3.text")
                    step("character.bubble", "about.step4.title", "about.step4.text")
                }

                VStack(alignment: .leading, spacing: 10) {
                    Text("about.sources").font(.title3.bold())
                    source("about.source1.title", "about.source1.text")
                    source("about.source2.title", "about.source2.text")
                    source("about.source3.title", "about.source3.text")
                }

                VStack(alignment: .leading, spacing: 10) {
                    Label("about.privacy", systemImage: "lock").font(.title3.bold())
                    Text("about.privacy.text").font(.subheadline).foregroundStyle(.secondary)
                    Text("about.medical").font(.subheadline).foregroundStyle(.secondary)
                }
            }
            .padding(20)
            .frame(maxWidth: 700)
            .frame(maxWidth: .infinity)
        }
        .navigationTitle(Text(verbatim: "Lab Fahmi"))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { AppToolbar(model: model) }
    }

    private func step(_ symbol: String, _ title: LocalizedStringKey, _ text: LocalizedStringKey) -> some View {
        Label {
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(.headline)
                Text(text).font(.subheadline).foregroundStyle(.secondary)
            }
        } icon: {
            Image(systemName: symbol).foregroundStyle(Theme.primary)
        }
    }

    private func source(_ title: LocalizedStringKey, _ text: LocalizedStringKey) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title).font(.subheadline.weight(.semibold))
            Text(text).font(.footnote).foregroundStyle(.secondary)
        }
    }
}
