import Foundation

/// Rules and explanations: a Swift port of the web version's `rules.py`, `explain.py`, `results.py`,
/// `quick.py` and `narration.py`. Plain if/else rules on the team's ranges, and the team's pre-written
/// Egyptian Arabic text. Nothing is generated.
struct ReportAnalysis {
    let knowledge: KnowledgeBase

    /// A normal value within 5% of a limit is "near the edge".
    static let edge = 0.05
    /// A value 5x beyond a limit is probably an OCR slip (4.6 read as 46): ask to check.
    static let far = 5.0
    /// Vision line confidence (0...1) below which the user must confirm the number.
    /// Measured on the 30 synthetic reports: Vision gives 1.0, 0.5 or 0.3; every wrong value had 1.0,
    /// so this only asks about the least certain readings. (The web used Tesseract's own 0-100 scale.)
    static let minimumConfidence: Float = 0.5
    /// Results explained one by one in the spoken summary; the rest are only named.
    static let maxDetailed = 4

    // MARK: - Whole report (results.py)

    /// Runs every rule and builds the screen data. `panelIDs` are the panels found by keyword, in order.
    func finish(known: [MarkerResult], unknown: [UnknownTest], sex: Sex?, panelIDs: [String]) -> LabReport {
        var results = known.map { rate($0, sex: sex) }
        for index in results.indices {
            if results[index].confirmed { results[index].checkValue = false }
            let unsure = (results[index].confidence ?? 1) < Self.minimumConfidence
            results[index].uncertain = !results[index].confirmed && (results[index].checkValue || unsure)
            results[index] = explain(results[index])
        }

        var ids = panelIDs
        for result in results where !ids.contains(result.panel) { ids.append(result.panel) }
        let panels = ids.compactMap { id -> PanelGroup? in
            guard let panel = knowledge.panelsByID[id] else { return nil }
            return PanelGroup(id: id, en: panel.en, ar: panel.ar, markers: results.filter { $0.panel == id })
        }
        let (count, summaryText) = summary(results)
        let doctor = doctorQuestions(results)
        return LabReport(panels: panels, unknown: unknown, sex: sex, attentionCount: count, summaryAR: summaryText,
                         questionsAR: doctor, quickAR: quickQuestions(results, doctor: doctor),
                         spokenAR: narration(results, panelIDs: ids))
    }

    /// The same rules again after the user confirmed a number. We never guess it ourselves.
    func confirm(_ marker: String, value: Double, in report: LabReport, panelIDs: [String]) -> LabReport {
        let known = report.markers.map { result -> MarkerResult in
            guard result.marker == marker else { return result }
            var updated = result
            updated.value = value
            updated.confirmed = true
            return updated
        }
        return finish(known: known, unknown: report.unknown, sex: report.sex, panelIDs: panelIDs)
    }

    // MARK: - Rules (rules.py)

    /// (low, high); nil = no limit. If the sex is unknown and ranges differ by sex, the WIDER range is
    /// used, so a value normal for either sex is never flagged.
    func range(for marker: MarkerDefinition, sex: Sex?) -> (low: Double?, high: Double?) {
        if let any = marker.ranges.first(where: { $0.key == "any" }) { return (any.low, any.high) }
        if let sex, let own = marker.ranges.first(where: { $0.key == sex.rawValue }) { return (own.low, own.high) }
        let lows = marker.ranges.compactMap(\.low), highs = marker.ranges.compactMap(\.high)
        return (lows.min(), highs.max())
    }

    static func classify(_ value: Double, low: Double?, high: Double?) -> (ResultStatus, nearEdge: Bool) {
        if let low, value < low { return (.low, false) }
        if let high, value > high { return (.high, false) }
        let near = [low, high].contains { limit in limit.map { abs(value - $0) <= edge * abs($0) } ?? false }
        return (.normal, near)
    }

    static func looksMisread(_ value: Double, low: Double?, high: Double?) -> Bool {
        (high.map { value > far * $0 } ?? false) || (low.map { value < $0 / far } ?? false)
    }

    private func rate(_ result: MarkerResult, sex: Sex?) -> MarkerResult {
        var rated = result
        guard let marker = knowledge.markersByID[result.marker] else { return rated }
        let (low, high) = range(for: marker, sex: sex)
        rated.low = low
        rated.high = high
        (rated.status, rated.nearEdge) = Self.classify(result.value, low: low, high: high)
        rated.checkValue = Self.looksMisread(result.value, low: low, high: high) || result.decimalFixed
        return rated
    }

    // MARK: - Explanations (explain.py)

    private func explain(_ result: MarkerResult) -> MarkerResult {
        var explained = result
        guard let marker = knowledge.markersByID[result.marker] else { return explained }
        explained.nameEN = marker.en
        explained.nameAR = marker.ar
        explained.aboutAR = knowledge.info[result.marker]?.ar ?? ""
        explained.aboutEN = knowledge.info[result.marker]?.en ?? ""
        var text = knowledge.explanations[result.marker]?[result.status.rawValue] ?? ""
        if result.nearEdge { text += " " + knowledge.template("edge") }
        if result.checkValue { text = knowledge.template("check_value") + " " + text }
        explained.textAR = text
        return explained
    }

    func summary(_ results: [MarkerResult]) -> (Int, String) {
        let count = results.filter { $0.status != .normal }.count
        switch count {
        case 0: return (0, knowledge.template("summary_none"))
        case 1: return (1, knowledge.template("summary_one"))
        default: return (count, Self.fill(knowledge.template("summary_some"), ["count": "\(count)"]))
        }
    }

    /// Exactly 3 Arabic questions: first about abnormal results, then general ones.
    func doctorQuestions(_ results: [MarkerResult]) -> [String] {
        var questions: [String] = []
        for result in results where result.status != .normal && questions.count < 2 {
            questions.append(Self.fill(knowledge.template("question_\(result.status.rawValue)"), ["name": result.nameAR]))
        }
        for general in knowledge.templates["questions_general"] as? [String] ?? [] where questions.count < 3 {
            questions.append(general)
        }
        return questions
    }

    // MARK: - Quick questions (quick.py)

    /// How far a low/high value is beyond its limit, as a fraction of that limit.
    static func gap(_ result: MarkerResult) -> Double {
        guard let limit = result.status == .low ? result.low : result.high, limit != 0 else { return 0 }
        return abs(result.value - limit) / abs(limit)
    }

    private func gapAnswer(_ result: MarkerResult) -> String {
        let isLow = result.status == .low
        let limit = (isLow ? result.low : result.high) ?? 0
        let diff = abs(result.value - limit)
        return Self.fill(knowledge.template(isLow ? "quick_gap_low" : "quick_gap_high"), [
            "value": Self.number(Self.round2(result.value)), "unit": result.unit, "limit": Self.number(limit),
            "diff": Self.number(Self.round2(diff)), "pct": "\(Int((100 * Self.gap(result)).rounded(.toNearestOrEven)))",
        ])
    }

    func quickQuestions(_ results: [MarkerResult], doctor: [String]) -> [QuickQuestion] {
        let flagged = results.filter { $0.status != .normal }.enumerated()
            .sorted { (Self.gap($0.element), -$0.offset) > (Self.gap($1.element), -$1.offset) }.map(\.element)
        let edge = results.filter { $0.status == .normal && $0.nearEdge }
        var out: [QuickQuestion] = []
        if let top = flagged.first {
            out.append(QuickQuestion(question: Self.fill(knowledge.template("quick_meaning_\(top.status.rawValue)"), ["name": top.nameAR]),
                                     answer: top.textAR))
            out.append(QuickQuestion(question: Self.fill(knowledge.template("quick_gap_q"), ["name": top.nameAR]),
                                     answer: gapAnswer(top)))
        } else {
            let names = edge.map(\.nameAR).joined(separator: "، ")
            let near = edge.isEmpty ? "" : Self.fill(knowledge.template("quick_all_near"), ["names": names])
            out.append(QuickQuestion(question: knowledge.template("quick_all_q"), answer: knowledge.template("quick_all_a") + near))
            if let first = edge.first {
                out.append(QuickQuestion(question: Self.fill(knowledge.template("quick_edge_q"), ["name": first.nameAR]),
                                         answer: first.textAR))
            }
        }
        out.append(QuickQuestion(question: knowledge.template("quick_doctor_q"),
                                 answer: doctor.map { "• \($0)" }.joined(separator: "\n")))
        return Array(out.prefix(3))
    }

    // MARK: - Spoken summary (narration.py)

    private func isCritical(_ result: MarkerResult) -> Bool {
        guard !result.uncertain,
              let limits = (knowledge.narration["critical_limits"] as? [String: [Any]])?[result.marker] else { return false }
        let low = (limits.first as? NSNumber)?.doubleValue, high = (limits.last as? NSNumber)?.doubleValue
        return (low.map { result.value < $0 } ?? false) || (high.map { result.value > $0 } ?? false)
    }

    private func rangeText(_ low: Double?, _ high: Double?) -> String {
        if let low, let high {
            return Self.fill(knowledge.narrationText("range_both"), ["lo": Self.number(low), "hi": Self.number(high)])
        }
        if let high { return Self.fill(knowledge.narrationText("range_hi"), ["hi": Self.number(high)]) }
        return Self.fill(knowledge.narrationText("range_lo"), ["lo": low.map(Self.number) ?? ""])
    }

    private func detail(_ result: MarkerResult, _ index: Int) -> String {
        let level = knowledge.narrationText(result.status.rawValue + (Self.gap(result) < 0.1 ? "_bit" : ""))
        let first = (result.textAR.components(separatedBy: ".").first ?? "") + "."
        let transitions = knowledge.narration["transitions"] as? [String] ?? [""]
        let lead = transitions[min(index, transitions.count - 1)]
        return lead + Self.fill(knowledge.narrationText("result"), [
            "name": result.nameAR, "value": result.qualifier + Self.number(result.value), "unit": result.unit,
            "range": rangeText(result.low, result.high), "level": level,
        ]) + " " + first
    }

    /// Arabic names joined naturally: "أ، ب وج".
    static func names(_ results: [MarkerResult]) -> String {
        let names = results.map(\.nameAR)
        guard let last = names.last else { return "" }
        return names.count == 1 ? last : names.dropLast().joined(separator: "، ") + " و" + last
    }

    func narration(_ results: [MarkerResult], panelIDs: [String]) -> String {
        let sure = results.filter { !$0.uncertain }
        let unclear = results.filter(\.uncertain)
        let critical = sure.filter(isCritical)
        let flagged = sure.filter { $0.status != .normal && !critical.contains($0) }.enumerated()
            .sorted { (Self.gap($0.element), -$0.offset) > (Self.gap($1.element), -$1.offset) }.map(\.element)
        let normal = sure.filter { $0.status == .normal }
        let text = knowledge.narrationText

        var out: [String]
        if !critical.isEmpty {
            out = [text("open_critical")] + critical.map {
                Self.fill(text("critical"), ["name": $0.nameAR, "value": Self.number($0.value), "unit": $0.unit])
            }
        } else if !unclear.isEmpty {
            out = [text("open_unclear")]
        } else if flagged.isEmpty {
            out = [text("open_good")]
        } else if flagged.count <= max(2, sure.count / 4) {
            out = [Self.fill(text("open_most"), ["n": flagged.count == 1 ? text("n_one") : text("n_some")])]
        } else {
            out = [text("open_several")]
        }
        let panelTexts = knowledge.narration["panels"] as? [String: String] ?? [:]
        let used = panelIDs.filter { id in results.contains { $0.panel == id } }
        out += used.prefix(2).compactMap { panelTexts[$0] }
        out += flagged.prefix(Self.maxDetailed).enumerated().map { detail($1, $0) }
        let rest = Array(flagged.dropFirst(Self.maxDetailed))
        if !rest.isEmpty { out.append("وكمان \(Self.names(rest)) برا المعدل، وتفاصيلهم قدامك في الشاشة.") }
        let edge = normal.filter(\.nearEdge)
        let plain = Array(normal.filter { !$0.nearEdge }.prefix(4))
        if !plain.isEmpty {
            out.append(Self.fill(text(plain.count > 1 ? "normal_group" : "normal_one"), ["names": Self.names(plain)]))
        }
        if !edge.isEmpty { out.append(Self.fill(text("edge"), ["names": Self.names(Array(edge.prefix(2)))])) }
        if !unclear.isEmpty { out.append(Self.fill(text("unclear"), ["names": Self.names(unclear)])) }
        let important = critical + flagged
        out.append(important.isEmpty ? text("next_good")
                   : Self.fill(text("next"), ["names": Self.names(Array(important.prefix(2)))]))
        out.append(text("close"))
        return out.joined(separator: "\n")
    }

    // MARK: - Helpers

    /// Fills "{name}"-style placeholders, like Python's str.format.
    static func fill(_ template: String, _ values: [String: String]) -> String {
        values.reduce(template) { $0.replacingOccurrences(of: "{\($1.key)}", with: $1.value) }
    }

    /// A number as text without changing it: 13.0 -> "13", 4.25 -> "4.25".
    static func number(_ value: Double) -> String {
        value.rounded() == value && abs(value) < 1e15 ? String(Int(value)) : "\(value)"
    }

    static func round2(_ value: Double) -> Double { (value * 100).rounded(.toNearestOrEven) / 100 }
}
