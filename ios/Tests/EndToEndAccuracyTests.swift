import Foundation
import Testing
import UIKit
@testable import LabFahmi

/// Runs the app's full pipeline (photo quality check -> Apple Vision -> row grouping -> Swift parser and rules)
/// on the 30 synthetic reports in `python/data/synthetic` and scores it against `synthetic_truth.csv`,
/// the same way `web/eval/evaluate.mjs` scores the other versions.
///
/// It prints one `EVAL,` line per value read and one `EVALSUMMARY` line; `ios/eval/run_eval.sh` turns
/// them into `ios/eval/ios_results.csv`. Run it on a real iPhone: Vision on the simulator can differ.
struct EndToEndAccuracyTests {
    private struct Truth { let file: String; let marker: String; let value: Double }

    @Test(.timeLimit(.minutes(10))) func thirtySyntheticReports() async throws {
        let bundle = Bundle(for: BundleToken.self)
        let truthURL = try #require(bundle.url(forResource: "synthetic_truth", withExtension: "csv", subdirectory: "EvalReports"))
        let truth = try String(contentsOf: truthURL, encoding: .utf8)
            .split(whereSeparator: \.isNewline).dropFirst()
            .compactMap { line -> Truth? in
                let cells = line.split(separator: ",", omittingEmptySubsequences: false).map(String.init)
                guard cells.count >= 4, let value = Double(cells[3]) else { return nil }
                return Truth(file: cells[0], marker: cells[2], value: value)
            }
        let files = Set(truth.map(\.file)).sorted()
        #expect(files.count == 30)

        let reader = ReportReader(recognizer: VisionTextRecognizer(), knowledge: .shared)
        var read: [String: MarkerResult] = [:]
        var totalSeconds = 0.0
        print("EVAL,file,marker,value_read,uncertain,status_read,sex_read,seconds")
        for file in files {
            let name = (file as NSString).deletingPathExtension
            let url = try #require(bundle.url(forResource: name, withExtension: "jpg", subdirectory: "EvalReports"), "\(file)")
            let photo = try #require(UIImage(contentsOfFile: url.path).flatMap(ImagePreparation.upright))
            let start = Date()
            // Sex nil: read it from the report, like the other versions' evaluation.
            let analysis = try await reader.analyze(photo, sex: nil)
            let seconds = Date().timeIntervalSince(start)
            totalSeconds += seconds
            #expect(analysis.quality.isOK, "\(file) failed the photo quality check: \(analysis.quality.problems)")
            for marker in analysis.report.markers {
                read["\(file)|\(marker.marker)"] = marker
                print("EVAL,\(file),\(marker.marker),\(marker.value),\(marker.uncertain),\(marker.status.rawValue),"
                      + "\(analysis.report.sex?.rawValue ?? ""),\(String(format: "%.3f", seconds))")
            }
        }

        let found = truth.filter { read["\($0.file)|\($0.marker)"] != nil }
        let exact = found.filter { abs((read["\($0.file)|\($0.marker)"]?.value ?? .nan) - $0.value) < 1e-6 }
        let wrong = found.filter { item in !exact.contains { $0.file == item.file && $0.marker == item.marker } }
        let wrongUnwarned = wrong.filter { read["\($0.file)|\($0.marker)"]?.uncertain == false }
        print("EVALSUMMARY values=\(truth.count) found=\(found.count) exact=\(exact.count) wrong=\(wrong.count) "
              + "wrong_unwarned=\(wrongUnwarned.count) missed=\(truth.count - found.count) "
              + "seconds_per_report=\(String(format: "%.2f", totalSeconds / Double(files.count)))")
    }
}
