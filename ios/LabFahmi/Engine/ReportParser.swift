import Foundation

/// Turns OCR lines into test results with regular expressions: a Swift port of the web version's
/// `names.py`, `parser.py`, `units.py` and `panels.py`. Same rules, same data, same answers.
struct ReportParser {
    let knowledge: KnowledgeBase

    // MARK: - Names (names.py)

    /// OCR confuses look-alike characters, so both sides are "squashed" before comparing.
    static let lookAlike: [Character: Character] = ["0": "o", "1": "l", "i": "l", "|": "l", "8": "s", "5": "s"]

    /// Lower-case letters and digits only, with look-alikes merged: "S.G.O.T" and "8.G.0.T" both become "sgot".
    static func squash(_ text: String) -> String {
        String(text.lowercased().compactMap { char -> Character? in
            let mapped = lookAlike[char] ?? char
            return mapped.isLetter || mapped.isNumber ? mapped : nil
        })
    }

    /// (squashed alias, marker id), longest first so "HDL Cholesterol" wins over "HDL".
    private var aliases: [(alias: String, id: String)] {
        knowledge.markers
            .flatMap { marker in marker.aliases.map { (alias: Self.squash($0), id: marker.id) } }
            .enumerated()
            .sorted { ($0.element.alias.count, $1.offset) > ($1.element.alias.count, $0.offset) }
            .map(\.element)
    }

    /// The rest of the line after the name, if the line starts with `target` (a squashed alias).
    static func matchStart(_ line: String, _ target: String) -> Substring? {
        var built = ""
        var index = line.startIndex
        while index < line.endIndex {
            let char = line[index]
            let lower = char.lowercased().first ?? char
            let mapped = lookAlike[lower] ?? lower
            if mapped.isLetter || mapped.isNumber { built.append(mapped) }
            let next = line.index(after: index)
            if built.count >= target.count {
                // The name must end here: not followed by a letter, digit or "/" (as in mg/dL).
                let nextChar = next < line.endIndex ? line[next] : nil
                let endsName = nextChar.map { !($0.isLetter || $0.isNumber) && $0 != "/" } ?? true
                return built == target && endsName ? line[next...] : nil
            }
            index = next
        }
        return nil
    }

    /// (marker id, rest of the line). The name must be at the START of the line, so "mg" in "mg/dL"
    /// isn't read as Magnesium. If the line starts with one stray character ("| Hb"), we try without it.
    func matchMarker(_ line: String) -> (id: String, rest: String)? {
        let clean = line.replacing(/^[^A-Za-z0-9]+/, with: "")
        var tries = [clean]
        if let space = clean.firstIndex(of: " ") {
            let first = clean[..<space], after = clean[clean.index(after: space)...]
            if first.count == 1 && !after.isEmpty { tries.append(String(after)) }
        }
        let aliases = aliases
        for text in tries {
            for (alias, id) in aliases {
                if let rest = Self.matchStart(text, alias) { return (id, String(rest)) }
            }
        }
        return closeMatch(clean, aliases: aliases)
    }

    /// Fallback for garbled names ("Hacmeglobin"): the words before the first number or "(" must be
    /// at least 80% similar to a known name of 5+ letters (short names are too easy to confuse).
    private func closeMatch(_ line: String, aliases: [(alias: String, id: String)]) -> (id: String, rest: String)? {
        let headEnd = line.firstIndex { $0.isASCII && ($0.isNumber || $0 == "(") } ?? line.endIndex
        let name = Self.squash(String(line[..<headEnd]))
        var best: (id: String?, score: Double) = (nil, 0)
        for (alias, id) in aliases where alias.count >= 5 {
            let score = max(SequenceMatcher.ratio(name, alias), SequenceMatcher.ratio(String(name.prefix(alias.count)), alias))
            if score > best.score { best = (id, score) }
        }
        guard let id = best.id, best.score >= 0.8 else { return nil }
        return (id, String(line[headEnd...]))
    }

    // MARK: - Numbers and lines (parser.py)

    /// Builds a regular expression from a constant pattern. NSRegularExpression is used (not Swift Regex)
    /// because it supports lookbehind and matches Python's `re` behavior for these patterns.
    static func regex(_ pattern: String) -> NSRegularExpression {
        do { return try NSRegularExpression(pattern: pattern) } catch { preconditionFailure("Invalid pattern \(pattern): \(error)") }
    }

    /// A number like 13.5, 7,2 or 250,000 with an optional < or >. It must not be glued to other
    /// characters, and "1st" (as in "ESR 1st hour") is not a value.
    static let number = regex(#"([<>]?)\s*(?<![\w.])(\d+(?:[.,]\d+)*)(?![\d.,]*\d|st\b|nd\b|rd\b|th\b)"#)
    /// A test we don't know: a name made of letters, then a number.
    nonisolated(unsafe) static let unknownTest = /^([A-Za-z][A-Za-z .()\/-]{2,40}?)\s*:?\s+([<>]?\d+(?:[.,]\d+)?)(?!\S)/
    static let notATest: Set<String> = ["age", "date", "patient", "name", "sex", "gender", "tel", "phone", "page",
                                        "id", "no", "year", "years", "lab", "laboratory", "dr", "street", "branch"]

    /// "250,000" is thousands; "7,2" is a decimal comma.
    static func toDouble(_ text: some StringProtocol) -> Double? {
        let text = String(text)
        if text.wholeMatch(of: /\d{1,3}(,\d{3})+/) != nil { return Double(text.replacing(",", with: "")) }
        return Double(text.replacing(",", with: "."))
    }

    func parseUnknown(_ line: String) -> UnknownTest? {
        let trimmed = line.trimmingCharacters(in: .whitespaces)
        guard let found = trimmed.prefixMatch(of: Self.unknownTest) else { return nil }
        let words = Set(found.1.lowercased().matches(of: /[a-z]+/).map { String($0.output) })
        guard words.isDisjoint(with: Self.notATest),
              let value = Self.toDouble(found.2.trimmingCharacters(in: CharacterSet(charactersIn: "<>"))) else { return nil }
        return UnknownTest(name: found.1.trimmingCharacters(in: .whitespaces), value: value)
    }

    /// One OCR line -> a result, an unknown test, or nothing.
    func parseLine(_ line: OCRLine) -> ParsedLine? {
        guard let (id, rest) = matchMarker(line.text) else {
            return parseUnknown(line.text).map(ParsedLine.unknown)
        }
        guard let marker = knowledge.markersByID[id],
              let found = Self.number.firstMatch(in: rest, range: NSRange(rest.startIndex..., in: rest)),
              let whole = Range(found.range, in: rest),
              let qualifierRange = Range(found.range(at: 1), in: rest),
              let numberRange = Range(found.range(at: 2), in: rest) else { return nil }
        let numberText = rest[numberRange]
        let before = rest[..<whole.lowerBound]
        // Inside an open "(": that's the range, not the result.
        if before.filter({ $0 == "(" }).count > before.filter({ $0 == ")" }).count { return nil }
        let after = rest[whole.upperBound...]
        // Extra safety (not in the web version): a number that starts a range like "7 - 56" means the
        // result itself wasn't read. Showing the range's low end as the result would be wrong.
        if after.prefixMatch(of: /\s*[-–]\s*\d/) != nil { return nil }
        guard var value = Self.toDouble(numberText) else { return nil }

        if let scale = marker.countScale, value >= 1000 { value /= scale }  // 250,000/uL -> 250 x10^3/uL
        var fixed = false
        // OCR often loses the tiny decimal point (13.2 -> 132). If the value is impossible for a human
        // but /10 is possible, put the point back and flag it for the user.
        if !numberText.contains("."), let max = marker.max, value > max, max >= value / 10 {
            value /= 10
            fixed = true
        }
        return .known(MarkerResult(
            marker: id, panel: marker.panel, value: value, qualifier: String(rest[qualifierRange]), unit: marker.unit,
            unitRead: Self.readUnit(after), decimalFixed: fixed, line: line.text,
            box: line.boundingBox, confidence: line.confidence, sourceLine: line.index))
    }

    /// All lines -> (known results, unknown tests). Each known test is kept once (the first one).
    func parseReport(_ lines: [OCRLine]) -> (known: [MarkerResult], unknown: [UnknownTest]) {
        var known: [MarkerResult] = [], unknown: [UnknownTest] = [], seen: Set<String> = []
        for line in lines {
            switch parseLine(line) {
            case .known(let result) where !seen.contains(result.marker):
                seen.insert(result.marker)
                known.append(result)
            case .unknown(let test):
                unknown.append(test)
            default:
                break
            }
        }
        return (known, unknown)
    }

    /// "male", "female" or nil, read from "Sex:" or "Gender:" on the report.
    static func detectSex(_ text: String) -> Sex? {
        let low = text.lowercased()
        let pattern = regex(#"\b(sex|gender)\s*[:\-]?\s*(male|female|m|f)\b"#)
        guard let found = pattern.firstMatch(in: low, range: NSRange(low.startIndex..., in: low)),
              let word = Range(found.range(at: 2), in: low) else { return nil }
        return low[word].hasPrefix("f") ? .female : .male
    }

    // MARK: - Units (units.py)

    static let extraUnits: Set<String> = ["g/l", "umol/l", "mmol/l", "mg/l", "iu/l", "miu/l", "uiu/ml", "10^9/l", "10^12/l", "mg%"]
    nonisolated(unsafe) static let unitPattern = /[a-zA-Zµμ%^*\d.]+(?:\/[a-zA-Zµμ]+)+|%|\bf[lL]\b|\bpg\b/

    /// "x10^3/µL" and "10^3/uL" both become "10^3/ul".
    static func normalizeUnit(_ unit: some StringProtocol) -> String {
        unit.lowercased().replacing("µ", with: "u").replacing("μ", with: "u").replacing(/^x|\s|\*/, with: "")
    }

    /// The printed unit after the number, if it's one we know. OCR noise is ignored, never guessed.
    static func readUnit(_ afterNumber: some StringProtocol) -> String? {
        guard let found = String(afterNumber).firstMatch(of: unitPattern) else { return nil }
        let unit = normalizeUnit(found.output)
        let known = Set(KnowledgeBase.shared.markers.map { normalizeUnit($0.unit) }).union(extraUnits)
        return known.contains(unit) ? unit : nil
    }

    // MARK: - Panels (panels.py)

    /// Panel ids whose keywords appear as whole words in the report, in panels.json order.
    func detectPanels(_ text: String) -> [String] {
        let low = text.lowercased()
        return knowledge.panels.filter { panel in
            panel.keywords.contains { keyword in
                let pattern = "(?<![a-z0-9])" + NSRegularExpression.escapedPattern(for: keyword) + "(?![a-z0-9])"
                return low.range(of: pattern, options: .regularExpression) != nil
            }
        }.map(\.id)
    }
}

enum ParsedLine {
    case known(MarkerResult)
    case unknown(UnknownTest)
}
