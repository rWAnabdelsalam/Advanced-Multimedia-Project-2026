import SwiftUI

/// Hosts the screens and applies the chosen language (Arabic by default) to all of them.
struct RootView: View {
    @State var model: AppModel
    @AppStorage(AppLanguage.storageKey) private var language: AppLanguage = .arabic

    var body: some View {
        NavigationStack(path: $model.path) {
            UploadView(model: model)
                .navigationDestination(for: AppModel.Route.self) { route in
                    switch route {
                    case .processing: ProcessingView(model: model)
                    case .results: ResultsView(model: model)
                    case .about: AboutView(model: model)
                    }
                }
        }
        .tint(Theme.primary)
        .environment(\.locale, language.locale)
        .environment(\.layoutDirection, language.layoutDirection)
    }
}

/// Toolbar buttons shared by every screen: About and the English / عربي switch (like the web header).
struct AppToolbar: ToolbarContent {
    let model: AppModel
    @AppStorage(AppLanguage.storageKey) private var language: AppLanguage = .arabic

    var body: some ToolbarContent {
        ToolbarItemGroup(placement: .topBarTrailing) {
            Button {
                language = language == .arabic ? .english : .arabic
            } label: {
                // Named in the OTHER language, like the web: tap "English" to switch to English.
                Label { Text(verbatim: language == .arabic ? "English" : "عربي") } icon: { Image(systemName: "globe") }
                    .labelStyle(.titleAndIcon)
            }
            .accessibilityIdentifier("languageToggle")
            if model.path.last != .about {
                Button("nav.about", systemImage: "info.circle") { model.path.append(.about) }
            }
        }
    }
}
