import SwiftUI

/// App entry point. The real reader (Vision + the rules engine) is created here; tests pass fakes instead.
@main
struct LabFahmiApp: App {
    init() {
        // UI tests pass this flag to start like a fresh install (Arabic).
        if ProcessInfo.processInfo.arguments.contains("-uiTestReset") {
            UserDefaults.standard.removeObject(forKey: AppLanguage.storageKey)
        }
    }

    var body: some Scene {
        WindowGroup {
            RootView(model: AppModel(reader: ReportReader(recognizer: VisionTextRecognizer(), knowledge: .shared)))
        }
    }
}
