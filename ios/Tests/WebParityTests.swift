import CoreGraphics
import Foundation
import Testing
@testable import LabFahmi

final class BundleToken {}

/// The web version's Python engine was run on the text rows of its 30 synthetic reports
/// (Tests/Fixtures/web_parity.json). The Swift engine must give the same answers on the same rows.
struct WebParityTests {
    struct Report: Decodable {
        struct Known: Decodable {
            let marker: String, value: Double, qualifier: String, decimal_fixed: Bool, unit_read: String?
            let status: String, near_edge: Bool, check_value: Bool, uncertain: Bool, range: [Double?], text_ar: String
        }
        struct Unknown: Decodable { let name: String, value: Double }
        let lines: [String], sex: String?, panels: [String], known: [Known], unknown: [Unknown]
        let attention_count: Int, summary_ar: String, questions_ar: [String], quick_q: [String], spoken_ar: String
    }

    static let reports: [String: Report] = {
        guard let url = Bundle(for: BundleToken.self).url(forResource: "web_parity", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let reports = try? JSONDecoder().decode([String: Report].self, from: data) else { return [:] }
        return reports
    }()

    @Test func fixtureLoaded() {
        #expect(Self.reports.count == 30)
    }

    /// The 30 synthetic report names (report_01.jpg ... report_30.jpg).
    nonisolated static let names = (1...30).map { String(format: "report_%02d.jpg", $0) }

    @Test(arguments: names)
    func swiftMatchesWeb(name: String) throws {
        let expected = try #require(Self.reports[name])
        let knowledge = KnowledgeBase.shared
        let parser = ReportParser(knowledge: knowledge)
        let lines = expected.lines.enumerated().map {
            OCRLine(index: $0.offset, text: $0.element, confidence: 1, boundingBox: .zero)
        }
        let text = expected.lines.joined(separator: "\n")
        let sex = ReportParser.detectSex(text)
        #expect(sex?.rawValue == expected.sex)

        let (known, unknown) = parser.parseReport(lines)
        let report = ReportAnalysis(knowledge: knowledge)
            .finish(known: known, unknown: unknown, sex: sex, panelIDs: parser.detectPanels(text))

        #expect(report.panels.map(\.id) == expected.panels)
        let markers = report.panels.flatMap(\.markers)
        // Same results in the same reading order.
        let byLine = known.map(\.marker)
        #expect(byLine == expected.known.map(\.marker))
        for want in expected.known {
            let got = try #require(markers.first { $0.marker == want.marker })
            #expect(got.value == want.value, "\(want.marker) value")
            #expect(got.qualifier == want.qualifier)
            #expect(got.decimalFixed == want.decimal_fixed)
            #expect(got.unitRead == want.unit_read, "\(want.marker) unit")
            #expect(got.status.rawValue == want.status, "\(want.marker) status")
            #expect(got.nearEdge == want.near_edge)
            #expect(got.checkValue == want.check_value)
            #expect(got.uncertain == want.uncertain)
            #expect([got.low, got.high] == want.range)
            #expect(got.textAR == want.text_ar)
        }
        #expect(report.unknown.map(\.name) == expected.unknown.map(\.name))
        #expect(report.unknown.map(\.value) == expected.unknown.map(\.value))
        #expect(report.attentionCount == expected.attention_count)
        #expect(report.summaryAR == expected.summary_ar)
        #expect(report.questionsAR == expected.questions_ar)
        #expect(report.quickAR.map(\.question) == expected.quick_q)
        #expect(report.spokenAR == expected.spoken_ar)
    }
}

struct EngineRuleTests {
    @Test func numbersLikeTheWeb() {
        #expect(ReportParser.toDouble("250,000") == 250_000)
        #expect(ReportParser.toDouble("7,2") == 7.2)
        #expect(ReportParser.toDouble("13.5") == 13.5)
    }

    @Test func lostDecimalPointIsPutBackAndFlagged() throws {
        let parser = ReportParser(knowledge: .shared)
        let line = OCRLine(index: 0, text: "Hemoglobin 132 g/dL 13.5 - 17.5", confidence: 1, boundingBox: .zero)
        guard case .known(let result) = parser.parseLine(line) else {
            Issue.record("expected a result")
            return
        }
        #expect(result.value == 13.2)
        #expect(result.decimalFixed)
    }

    @Test func rangeStartIsNeverTakenAsTheResult() {
        let parser = ReportParser(knowledge: .shared)
        let line = OCRLine(index: 0, text: "SGPT U/L 7 - 56", confidence: 1, boundingBox: .zero)
        #expect(parser.parseLine(line) == nil)
    }

    @Test func statusBoundariesAreNormal() {
        #expect(ReportAnalysis.classify(13.5, low: 13.5, high: 17.5).0 == .normal)
        #expect(ReportAnalysis.classify(17.5, low: 13.5, high: 17.5).0 == .normal)
        #expect(ReportAnalysis.classify(13.4, low: 13.5, high: 17.5).0 == .low)
        #expect(ReportAnalysis.classify(17.6, low: 13.5, high: 17.5).0 == .high)
    }

    @Test func pythonSimilarityRatio() {
        // Values from Python: difflib.SequenceMatcher(None, a, b).ratio()
        #expect(abs(SequenceMatcher.ratio("hacmeglobln", "hemoglobln") - 0.7619047619047619) < 1e-12)
        #expect(SequenceMatcher.ratio("serumcreatlnlne", "creatlnlne") == 0.8)
        #expect(abs(SequenceMatcher.ratio("abxcdyef", "abcdef") - 0.8571428571428571) < 1e-12)
        #expect(abs(SequenceMatcher.ratio("mean corp", "meancorpuscular") - 0.6666666666666666) < 1e-12)
        #expect(SequenceMatcher.ratio("abc", "abc") == 1)
        #expect(SequenceMatcher.ratio("abc", "xyz") == 0)
    }

    @Test func confirmingAValueRerunsTheRules() throws {
        let knowledge = KnowledgeBase.shared
        let parser = ReportParser(knowledge: knowledge)
        let line = OCRLine(index: 0, text: "Hemoglobin 132 g/dL", confidence: 1, boundingBox: .zero)
        let (known, unknown) = parser.parseReport([line])
        let analysis = ReportAnalysis(knowledge: knowledge)
        let report = analysis.finish(known: known, unknown: unknown, sex: .male, panelIDs: [])
        #expect(report.markers.first?.uncertain == true)
        let confirmed = analysis.confirm("hemoglobin", value: 14, in: report, panelIDs: report.panels.map(\.id))
        let result = try #require(confirmed.markers.first)
        #expect(result.value == 14)
        #expect(!result.uncertain)
        #expect(result.status == .normal)
    }
}
