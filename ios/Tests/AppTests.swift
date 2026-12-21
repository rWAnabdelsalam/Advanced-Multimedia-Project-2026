import Foundation
import Testing
import UIKit
@testable import LabFahmi

/// Spoken text must match the web version's speech_text.py word for word.
struct SpeechTextTests {
    @Test func numbersInEgyptianArabic() {
        #expect(SpeechText.integerWords(229) == "ميتين وتسعة وعشرين")
        #expect(SpeechText.integerWords(1500) == "ألف وخمسمية")
        #expect(SpeechText.numberWords("12.5") == "اتناشر فاصلة خمسة")
        #expect(SpeechText.numberWords("0.06") == "صفر فاصلة صفر ستة")
    }

    @Test func matchesWebForAll30Reports() throws {
        let url = try #require(Bundle(for: BundleToken.self).url(forResource: "speech_parity", withExtension: "json"))
        let cases = try #require(JSONSerialization.jsonObject(with: Data(contentsOf: url)) as? [String: [String: Any]])
        #expect(cases.count == 30)
        for (name, item) in cases.sorted(by: { $0.key < $1.key }) {
            let swift = SpeechText.toSpeech(item["spoken"] as? String ?? "", lexicon: KnowledgeBase.shared.speechLexicon)
            #expect(swift == item["speech"] as? String, "\(name)")
        }
    }

    @Test func chunksMatchWebForAll30Reports() throws {
        let url = try #require(Bundle(for: BundleToken.self).url(forResource: "speech_parity", withExtension: "json"))
        let cases = try #require(JSONSerialization.jsonObject(with: Data(contentsOf: url)) as? [String: [String: Any]])
        for (name, item) in cases.sorted(by: { $0.key < $1.key }) {
            let swift = SpeechText.plan(item["spoken"] as? String ?? "", lexicon: KnowledgeBase.shared.speechLexicon)
            #expect(swift == item["chunks"] as? [String], "\(name)")
        }
    }
}

/// The photo quality check, like the web's quality.py.
struct PhotoQualityTests {
    private func image(width: Int, height: Int, draw: (CGContext) -> Void) throws -> CGImage {
        let context = try #require(CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                                             space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue))
        draw(context)
        return try #require(context.makeImage())
    }

    @Test func sharpTextPasses() throws {
        let page = try image(width: 1200, height: 1600) { context in
            context.setFillColor(gray: 1, alpha: 1)
            context.fill(CGRect(x: 0, y: 0, width: 1200, height: 1600))
            context.setFillColor(gray: 0, alpha: 1)
            for row in stride(from: 40, to: 1560, by: 30) {
                for column in stride(from: 40, to: 1160, by: 14) { context.fill(CGRect(x: column, y: row, width: 6, height: 12)) }
            }
        }
        #expect(PhotoQuality.check(page).problems == [])
    }

    @Test func blankDarkSmallPhotoFails() throws {
        let page = try image(width: 400, height: 300) { context in
            context.setFillColor(gray: 0.1, alpha: 1)
            context.fill(CGRect(x: 0, y: 0, width: 400, height: 300))
        }
        #expect(PhotoQuality.check(page).problems == [.small, .blurry, .dark])
    }
}

/// The screen flow with a fake text reader: photo -> read -> results -> confirm -> start over.
struct AppModelTests {
    private static func piece(_ text: String, y: CGFloat) -> TextPiece {
        TextPiece(text: text, confidence: 1, topLeft: CGPoint(x: 100, y: y), topRight: CGPoint(x: 900, y: y),
                  bottomLeft: CGPoint(x: 100, y: y + 30), bottomRight: CGPoint(x: 900, y: y + 30))
    }

    @Test func sampleReportFlow() async throws {
        let fake = FakeTextRecognizer(result: .success([
            Self.piece("Complete Blood Count", y: 100),
            Self.piece("Hemoglobin 132 g/dL 13.5 - 17.5", y: 200),
        ]))
        let model = AppModel(reader: ReportReader(recognizer: fake, knowledge: .shared))
        model.sex = .male
        model.loadSample()
        #expect(model.photo != nil)
        await model.explain()?.value
        #expect(model.path == [.processing])
        let marker = try #require(model.analysis?.report.markers.first)
        #expect(marker.marker == "hemoglobin")
        #expect(marker.uncertain)

        model.confirm("hemoglobin", value: 14)
        let confirmed = try #require(model.analysis?.report.markers.first)
        #expect(confirmed.value == 14 && confirmed.status == .normal && !confirmed.uncertain)

        model.startOver()
        #expect(model.photo == nil && model.analysis == nil && model.path.isEmpty)
    }

    @Test func readErrorIsShown() async {
        struct Broken: Error {}
        let model = AppModel(reader: ReportReader(recognizer: FakeTextRecognizer(result: .failure(Broken())), knowledge: .shared))
        model.loadSample()
        await model.explain()?.value
        #expect(model.failure == .readingFailed)
        #expect(model.path.isEmpty)
    }
}

/// Real Vision on the bundled sample report (runs on device or simulator).
struct SampleReportTests {
    @Test func visionReadsTheSample() async throws {
        let url = try #require(Bundle.main.url(forResource: "sample_report", withExtension: "jpg"))
        let photo = try #require(UIImage(contentsOfFile: url.path).flatMap(ImagePreparation.upright))
        let analysis = try await ReportReader(recognizer: VisionTextRecognizer(), knowledge: .shared).analyze(photo, sex: nil)
        #expect(analysis.quality.isOK)
        let lines = analysis.report.markers.map { "\($0.marker)=\($0.qualifier)\($0.value) \($0.status.rawValue)\($0.uncertain ? " CHECK" : "")" }
        print("SAMPLE sex=\(String(describing: analysis.report.sex)) panels=\(analysis.report.panels.map(\.id)) \(lines.joined(separator: ", "))")
        #expect(analysis.report.markers.count >= 10)
    }
}
