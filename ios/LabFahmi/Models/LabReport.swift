import CoreGraphics
import Foundation

enum Sex: String, Codable, CaseIterable, Sendable {
    case male, female
}

enum ResultStatus: String, Codable, Sendable {
    case low, normal, high
}

/// One test read from the report, with everything the screen needs.
/// Fields after `sourceLine` are filled in by `ReportAnalysis` (the rules), never by the parser.
struct MarkerResult: Identifiable, Equatable, Codable, Sendable {
    let marker: String
    var panel: String
    var value: Double
    /// "<" or ">" if printed before the number, else "".
    var qualifier: String
    /// The test's usual unit (from markers.json).
    var unit: String
    /// The unit printed on the report, if it's one we know (normalized). Used to compare reports safely.
    var unitRead: String?
    /// The decimal point was put back (13.2 read as 132): the user is asked to confirm.
    var decimalFixed: Bool
    /// The OCR line the value came from.
    var line: String
    /// Where that line is in the photo (fractions 0...1, top-left origin).
    var box: CGRect?
    var confidence: Float?
    var sourceLine: Int?

    var low: Double?
    var high: Double?
    var status: ResultStatus = .normal
    var nearEdge = false
    var checkValue = false
    /// The user confirmed this number by hand.
    var confirmed = false
    /// Not sure enough to explain yet: the user must confirm the number first.
    var uncertain = false
    var nameEN = ""
    var nameAR = ""
    var aboutAR = ""
    var aboutEN = ""
    var textAR = ""

    var id: String { marker }

    init(marker: String, panel: String, value: Double, qualifier: String, unit: String, unitRead: String?,
         decimalFixed: Bool, line: String, box: CGRect?, confidence: Float?, sourceLine: Int?) {
        self.marker = marker
        self.panel = panel
        self.value = value
        self.qualifier = qualifier
        self.unit = unit
        self.unitRead = unitRead
        self.decimalFixed = decimalFixed
        self.line = line
        self.box = box
        self.confidence = confidence
        self.sourceLine = sourceLine
    }
}

/// A test-looking line we don't have in our table yet.
struct UnknownTest: Equatable, Codable, Sendable {
    let name: String
    let value: Double
}

/// One tab on the results screen (CBC, Liver...).
struct PanelGroup: Identifiable, Equatable, Codable, Sendable {
    let id: String
    let en: String
    let ar: String
    var markers: [MarkerResult]
}

/// A one-tap question about this report with a ready answer (no text is generated).
struct QuickQuestion: Equatable, Codable, Sendable {
    let question: String
    let answer: String
}

/// Everything the results screen shows. Built only by `ReportAnalysis.finish`, also after the user
/// confirms a number, so the same rules always run.
struct LabReport: Equatable, Codable, Sendable {
    var panels: [PanelGroup]
    var unknown: [UnknownTest]
    var sex: Sex?
    var attentionCount: Int
    var summaryAR: String
    var questionsAR: [String]
    var quickAR: [QuickQuestion]
    var spokenAR: String

    var markers: [MarkerResult] { panels.flatMap(\.markers) }
}
