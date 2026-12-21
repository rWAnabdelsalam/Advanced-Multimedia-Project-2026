import SwiftUI

/// The language the app speaks. Arabic is the default; English is an option.
///
/// The choice is applied to the whole view tree through the SwiftUI environment
/// (`locale` and `layoutDirection`), so it switches instantly without restarting the app.
enum AppLanguage: String, CaseIterable, Identifiable, Sendable {
    case arabic = "ar"
    case english = "en"

    /// `@AppStorage` key that remembers the user's choice.
    static let storageKey = "appLanguage"

    var id: String { rawValue }

    var locale: Locale { Locale(identifier: rawValue) }

    var layoutDirection: LayoutDirection {
        self == .arabic ? .rightToLeft : .leftToRight
    }

    /// Each language is named in its own script, as iOS does in its language lists,
    /// so it stays readable whichever language is active. Not translated on purpose.
    var nativeName: String {
        switch self {
        case .arabic: "العربية"
        case .english: "English"
        }
    }
}
