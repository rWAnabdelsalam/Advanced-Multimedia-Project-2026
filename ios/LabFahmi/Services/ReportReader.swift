import CoreGraphics
import Foundation
import UIKit
import Vision

/// Everything we learned from one photo. Lives in memory only; the photo is never saved.
struct Analysis: Equatable {
    let photo: UIImage
    let quality: PhotoQuality
    /// The rows read from the photo (empty if the quality check failed).
    let lines: [OCRLine]
    /// How much the page was tilted, in degrees (rows were straightened by this much).
    let tiltDegrees: Double
    var report: LabReport
}

/// Finds text pieces in a photo. A protocol so tests can use a fake instead of Vision.
protocol TextRecognizer: Sendable {
    func pieces(in image: CGImage) async throws -> [TextPiece]
}

/// Reads text on device with Vision. Settings were chosen by measuring the web version's 30 synthetic
/// reports against their true values: English with language correction read 98.4% of values and
/// 95.8% exactly, the same as the web version's Tesseract. Adding Arabic made it slightly worse,
/// and the reports are printed in English, like the web version assumes.
struct VisionTextRecognizer: TextRecognizer {
    func pieces(in image: CGImage) async throws -> [TextPiece] {
        var request = RecognizeTextRequest()
        request.recognitionLevel = .accurate
        request.usesLanguageCorrection = true
        request.recognitionLanguages = [Locale.Language(identifier: "en-US")]
        let observations = try await request.perform(on: image, orientation: .up)
        let size = CGSize(width: image.width, height: image.height)
        return observations.compactMap { observation in
            guard let best = observation.topCandidates(1).first else { return nil }
            return TextPiece(
                text: best.string, confidence: best.confidence,
                topLeft: observation.topLeft.toImageCoordinates(size, origin: .upperLeft),
                topRight: observation.topRight.toImageCoordinates(size, origin: .upperLeft),
                bottomLeft: observation.bottomLeft.toImageCoordinates(size, origin: .upperLeft),
                bottomRight: observation.bottomRight.toImageCoordinates(size, origin: .upperLeft))
        }
    }
}

/// Returns fixed pieces, or throws. Used by tests and previews.
struct FakeTextRecognizer: TextRecognizer {
    var result: Result<[TextPiece], any Error>
    func pieces(in image: CGImage) async throws -> [TextPiece] { try result.get() }
}

/// The whole pipeline, like the web version's `pipeline.py`:
/// quality check -> read text (Vision) -> rows -> parse -> rules -> Arabic explanation.
struct ReportReader {
    let recognizer: any TextRecognizer
    let knowledge: KnowledgeBase

    /// - Parameter sex: chosen by the user, or nil to read it from the report.
    func analyze(_ photo: UIImage, sex: Sex?) async throws -> Analysis {
        guard let cgImage = photo.cgImage else { throw ReadError.unreadableImage }
        let quality = PhotoQuality.check(cgImage)
        let empty = LabReport(panels: [], unknown: [], sex: sex, attentionCount: 0, summaryAR: "",
                              questionsAR: [], quickAR: [], spokenAR: "")
        guard quality.isOK else {
            return Analysis(photo: photo, quality: quality, lines: [], tiltDegrees: 0, report: empty)
        }

        let pieces = try await recognizer.pieces(in: cgImage)
        try Task.checkCancellation()
        let size = CGSize(width: cgImage.width, height: cgImage.height)
        let lines = RowBuilder.rows(from: pieces, imageSize: size)
        let tilt = RowBuilder.tilt(of: pieces) * 180 / .pi

        let parser = ReportParser(knowledge: knowledge)
        let text = lines.map(\.text).joined(separator: "\n")
        let (known, unknown) = parser.parseReport(lines)
        let report = ReportAnalysis(knowledge: knowledge).finish(
            known: known, unknown: unknown, sex: sex ?? ReportParser.detectSex(text),
            panelIDs: parser.detectPanels(text))
        return Analysis(photo: photo, quality: quality, lines: lines, tiltDegrees: tilt, report: report)
    }

    enum ReadError: Error { case unreadableImage }
}
