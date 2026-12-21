import Foundation
import Observation
import UIKit

/// The app's flow, like the web version's App.jsx: upload -> processing -> results (+ about).
/// Holds the photo and results in memory only; "start over" forgets both.
@Observable
final class AppModel {
    enum Route: Hashable { case processing, results, about }
    enum Failure: Equatable { case unreadableImage, readingFailed, sampleMissing }

    var path: [Route] = []
    /// The chosen photo, already upright.
    private(set) var photo: UIImage?
    /// Chosen by the user; nil means "read it from the report".
    var sex: Sex?
    private(set) var isReading = false
    private(set) var failure: Failure?
    private(set) var analysis: Analysis?

    private let reader: ReportReader
    private var task: Task<Void, Never>?

    init(reader: ReportReader) {
        self.reader = reader
    }

    func choose(_ image: UIImage) {
        failure = nil
        photo = ImagePreparation.upright(image)
        if photo == nil { failure = .unreadableImage }
    }

    func choose(imageData: Data?) {
        guard let imageData, let image = UIImage(data: imageData) else {
            failure = .unreadableImage
            return
        }
        choose(image)
    }

    /// Our synthetic demo report from the web version (no real patient data).
    func loadSample() {
        guard let url = Bundle.main.url(forResource: "sample_report", withExtension: "jpg"),
              let image = UIImage(contentsOfFile: url.path) else {
            failure = .sampleMissing
            return
        }
        choose(image)
    }

    /// Reads the photo and moves to the processing screen. Returns the task so tests can wait for it.
    @discardableResult
    func explain() -> Task<Void, Never>? {
        guard let photo, !isReading else { return nil }
        failure = nil
        isReading = true
        let reader = reader, sex = sex
        let task = Task {
            do {
                let result = try await reader.analyze(photo, sex: sex)
                try Task.checkCancellation()
                analysis = result
                path = [.processing]
            } catch {
                if !Task.isCancelled { failure = .readingFailed }
            }
            isReading = false
        }
        self.task = task
        return task
    }

    func cancel() {
        task?.cancel()
        task = nil
        isReading = false
    }

    /// The user typed the right number: run the same rules again. We never guess it ourselves.
    func confirm(_ marker: String, value: Double) {
        guard var current = analysis else { return }
        current.report = ReportAnalysis(knowledge: reader.knowledge)
            .confirm(marker, value: value, in: current.report, panelIDs: current.report.panels.map(\.id))
        analysis = current
    }

    /// Forgets the photo and results and goes back to the first screen.
    func startOver() {
        cancel()
        photo = nil
        analysis = nil
        failure = nil
        path = []
    }
}
