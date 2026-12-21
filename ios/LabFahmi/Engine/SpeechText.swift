import Foundation

/// Turns the on-screen Arabic summary into text that is safe to SPEAK: a port of the web version's
/// `speech_text.py`. Units and abbreviations are spelled the way Egyptian doctors say them, and numbers
/// are read digit-exact in Egyptian Arabic (12.5 -> "اتناشر فاصلة خمسة"), never rounded or dropped.
/// The screen text is never changed.
enum SpeechText {
    static let ones = ["صفر", "واحد", "اتنين", "تلاتة", "أربعة", "خمسة", "ستة", "سبعة", "تمانية", "تسعة",
                       "عشرة", "حداشر", "اتناشر", "تلاتاشر", "أربعتاشر", "خمستاشر", "ستاشر", "سبعتاشر",
                       "تمنتاشر", "تسعتاشر"]
    static let tens = ["", "", "عشرين", "تلاتين", "أربعين", "خمسين", "ستين", "سبعين", "تمانين", "تسعين"]
    static let hundreds = ["", "مية", "ميتين", "تلتمية", "ربعمية", "خمسمية", "ستمية", "سبعمية", "تمنمية", "تسعمية"]

    /// 0...999 in Egyptian Arabic words: 229 -> "ميتين وتسعة وعشرين".
    static func below1000(_ n: Int) -> String {
        let (hundred, rest) = n.quotientAndRemainder(dividingBy: 100)
        var parts = hundred > 0 ? [hundreds[hundred]] : []
        if rest >= 20 {
            let (ten, one) = rest.quotientAndRemainder(dividingBy: 10)
            parts.append(one > 0 ? "\(ones[one]) و\(tens[ten])" : tens[ten])
        } else if rest > 0 || parts.isEmpty {
            parts.append(ones[rest])
        }
        return parts.joined(separator: " و")
    }

    /// Whole numbers below one million: 1500 -> "ألف وخمسمية".
    static func integerWords(_ n: Int) -> String {
        guard n >= 1000 else { return below1000(n) }
        let (thousands, rest) = n.quotientAndRemainder(dividingBy: 1000)
        let head = [1: "ألف", 2: "ألفين"][thousands] ?? "\(below1000(thousands)) \(thousands <= 10 ? "آلاف" : "ألف")"
        return head + (rest > 0 ? " و\(below1000(rest))" : "")
    }

    /// "12.5" or "0.06" -> exact spoken form; decimals are read digit by digit.
    static func numberWords(_ text: String) -> String {
        let parts = text.split(separator: ".", maxSplits: 1, omittingEmptySubsequences: false)
        // wholeNumberValue also reads Arabic digits (٣ -> 3), like Python's int().
        let digits = parts[0].compactMap(\.wholeNumberValue)
        guard !digits.isEmpty, digits.count == parts[0].count, digits.count <= 6 else { return text }
        let whole = digits.reduce(0) { $0 * 10 + $1 }
        var spoken = integerWords(whole)
        if parts.count > 1 {
            spoken += " فاصلة " + parts[1].compactMap { $0.wholeNumberValue }.map { ones[$0] }.joined(separator: " ")
        }
        return spoken
    }

    static func toSpeech(_ text: String, lexicon: [String: Any]) -> String {
        var text = replace(text, #"(\d)\s*-\s*(\d)"#, with: "$1 لحد $2")  // ranges: 13.5 - 17.5
        text = replace(text, #"([\x{0600}-\x{06FF}])(\d)"#, with: "$1 $2")   // "ب12" -> "ب 12"
        text = replaceAll(text, lexicon["units"] as? [String: String] ?? [:], #"(?<=\d)\s*%@(?![A-Za-z])"#)
        text = replaceAll(text, lexicon["terms"] as? [String: String] ?? [:], #"(?<![A-Za-z0-9])%@(?![A-Za-z0-9])"#)
        text = replaceAll(text, lexicon["symbols"] as? [String: String] ?? [:], #"%@\s*(?=\d)"#)
        text = replaceNumbers(text)
        text = text.replacingOccurrences(of: ":", with: "،")  // a colon becomes a short spoken pause
        text = replace(text, #"\s+"#, with: " ")
        return text.replacingOccurrences(of: " ،", with: "،").replacingOccurrences(of: " .", with: ".")
            .trimmingCharacters(in: .whitespaces)
    }

    /// Replaces each key of `table` (longest first) using a pattern built around it.
    private static func replaceAll(_ text: String, _ table: [String: String], _ pattern: String) -> String {
        table.keys.sorted { ($0.count, $1) > ($1.count, $0) }.reduce(text) { result, key in
            let built = pattern.replacingOccurrences(of: "%@", with: NSRegularExpression.escapedPattern(for: key))
            let replacement = NSRegularExpression.escapedTemplate(for: " \(table[key] ?? "") ")
            return replace(result, built, with: replacement)
        }
    }

    private static func replaceNumbers(_ text: String) -> String {
        let regex = ReportParser.regex(#"\d+(?:\.\d+)?"#)
        var result = text
        for match in regex.matches(in: text, range: NSRange(text.startIndex..., in: text)).reversed() {
            guard let range = Range(match.range, in: result) else { continue }
            result.replaceSubrange(range, with: numberWords(String(result[range])))
        }
        return result
    }

    private static func replace(_ text: String, _ pattern: String, with template: String) -> String {
        ReportParser.regex(pattern).stringByReplacingMatches(
            in: text, range: NSRange(text.startIndex..., in: text), withTemplate: template)
    }
}

extension SpeechText {
    /// Splits the spoken script into speech-ready chunks: a short first one so audio starts quickly, then
    /// big ones, so a whole summary costs only about 2 requests to the voice service.
    /// A port of the web version's `speech_chunks.js` `plan`.
    static func plan(_ script: String, lexicon: [String: Any], first: Int = 400, rest: Int = 4000) -> [String] {
        var chunks: [String] = []
        var buffer = ""
        for sentence in split(script.trimmingCharacters(in: .whitespacesAndNewlines), at: #"(?<=[.!?؟])\s+"#) {
            for part in pieces(toSpeech(sentence, lexicon: lexicon), max: rest) {
                if !buffer.isEmpty, length(buffer) + length(part) + 1 > (chunks.isEmpty ? first : rest) {
                    chunks.append(buffer)
                    buffer = part
                } else {
                    buffer = (buffer + " " + part).trimmingCharacters(in: .whitespaces)
                }
            }
        }
        return buffer.isEmpty ? chunks : chunks + [buffer]
    }

    /// One sentence cut into parts no longer than `max`: at Arabic commas if it has one, else at spaces.
    private static func pieces(_ sentence: String, max: Int) -> [String] {
        guard length(sentence) > max else { return [sentence] }
        let words = sentence.contains("،") ? split(sentence, at: #"(?<=[،,])\s+"#)
            : sentence.split(whereSeparator: \.isWhitespace).map(String.init)
        var parts: [String] = []
        var buffer = ""
        for word in words {
            if !buffer.isEmpty, length(buffer) + length(word) + 1 > max {
                parts.append(buffer)
                buffer = word
            } else {
                buffer = (buffer + " " + word).trimmingCharacters(in: .whitespaces)
            }
        }
        return buffer.isEmpty ? parts : parts + [buffer]
    }

    /// Length in code points, like Python and the web (Swift's `count` merges Arabic marks such as shadda).
    private static func length(_ text: String) -> Int { text.unicodeScalars.count }

    /// Like JavaScript's `text.split(regex)`: the pieces between the matches.
    private static func split(_ text: String, at pattern: String) -> [String] {
        var pieces: [String] = []
        var start = text.startIndex
        for match in ReportParser.regex(pattern).matches(in: text, range: NSRange(text.startIndex..., in: text)) {
            guard let range = Range(match.range, in: text) else { continue }
            pieces.append(String(text[start..<range.lowerBound]))
            start = range.upperBound
        }
        return pieces + [String(text[start...])]
    }
}
