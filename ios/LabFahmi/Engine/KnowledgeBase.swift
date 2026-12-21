import Foundation

/// One test the app knows, from `markers.json` (the same file the web version uses).
struct MarkerDefinition: Sendable {
    let id: String
    let panel: String
    let en: String
    let ar: String
    let unit: String
    let aliases: [String]
    /// "any", "male" or "female" -> [low, high]; nil means no limit on that side.
    let ranges: [(key: String, low: Double?, high: Double?)]
    /// Highest value a human can have, used to put back a lost decimal point.
    let max: Double?
    /// Counts printed in full (250,000/uL) are divided by this to match the unit (x10^3/uL).
    let countScale: Double?
}

/// A test group (CBC, liver...), from `panels.json`.
struct PanelDefinition: Sendable {
    let id: String
    let en: String
    let ar: String
    let keywords: [String]
}

/// All medical knowledge, loaded from the JSON files copied from the web version's `data/` folder.
///
/// As in the web version, knowledge lives in data, not code: adding a test means adding JSON entries.
/// Order matters (it sets the order of the panel tabs), and JSON objects don't keep their order once
/// decoded, so the files' key order is read separately.
struct KnowledgeBase {
    let markers: [MarkerDefinition]
    let markersByID: [String: MarkerDefinition]
    let panels: [PanelDefinition]
    let panelsByID: [String: PanelDefinition]
    /// marker id -> "low" / "normal" / "high" -> Egyptian Arabic text.
    let explanations: [String: [String: String]]
    /// Shared Arabic sentences (summary, doctor questions, quick answers...).
    let templates: [String: Any]
    /// marker id -> (ar, en) "What is this test?" text.
    let info: [String: (ar: String, en: String)]
    /// Spoken-summary wording from `narration_ar.json`.
    let narration: [String: Any]
    /// How units and abbreviations are SPOKEN, from `speech_lexicon_ar.json`.
    let speechLexicon: [String: Any]

    /// Loaded once from the app bundle.
    static let shared: KnowledgeBase = {
        do {
            return try KnowledgeBase(bundle: .main)
        } catch {
            // The data files ship inside the app; if they can't load, the build itself is broken.
            fatalError("Lab Fahmi data files are missing or invalid: \(error)")
        }
    }()

    enum LoadError: Error { case missing(String), invalid(String) }

    init(bundle: Bundle) throws {
        func load(_ name: String) throws -> (object: [String: Any], order: [String]) {
            guard let url = bundle.url(forResource: name, withExtension: "json") else { throw LoadError.missing(name) }
            let data = try Data(contentsOf: url)
            guard let object = try JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                throw LoadError.invalid(name)
            }
            return (object, Self.topLevelKeys(in: data))
        }

        let markerFile = try load("markers")
        markers = try markerFile.order.compactMap { id in
            guard let entry = markerFile.object[id] as? [String: Any] else { return nil }
            guard let panel = entry["panel"] as? String, let en = entry["en"] as? String,
                  let ar = entry["ar"] as? String, let unit = entry["unit"] as? String,
                  let aliases = entry["aliases"] as? [String], let range = entry["range"] as? [String: [Any]] else {
                throw LoadError.invalid("markers.\(id)")
            }
            // Keep a fixed order of sexes so "widest range" is computed the same way every time.
            let ranges = range.keys.sorted().map { key in
                (key: key, low: (range[key]?.first as? NSNumber)?.doubleValue,
                 high: (range[key]?.last as? NSNumber)?.doubleValue)
            }
            return MarkerDefinition(id: id, panel: panel, en: en, ar: ar, unit: unit, aliases: aliases, ranges: ranges,
                                    max: (entry["max"] as? NSNumber)?.doubleValue,
                                    countScale: (entry["count_scale"] as? NSNumber)?.doubleValue)
        }
        markersByID = Dictionary(uniqueKeysWithValues: markers.map { ($0.id, $0) })

        let panelFile = try load("panels")
        panels = panelFile.order.compactMap { id in
            guard let entry = panelFile.object[id] as? [String: Any],
                  let en = entry["en"] as? String, let ar = entry["ar"] as? String,
                  let keywords = entry["keywords"] as? [String] else { return nil }
            return PanelDefinition(id: id, en: en, ar: ar, keywords: keywords)
        }
        panelsByID = Dictionary(uniqueKeysWithValues: panels.map { ($0.id, $0) })

        let explanationFile = try load("explanations_ar").object
        templates = explanationFile["_templates"] as? [String: Any] ?? [:]
        explanations = explanationFile.compactMapValues { $0 as? [String: String] }

        info = try load("marker_info").object.compactMapValues { value in
            guard let entry = value as? [String: String], let ar = entry["ar"], let en = entry["en"] else { return nil }
            return (ar: ar, en: en)
        }
        narration = try load("narration_ar").object
        speechLexicon = try load("speech_lexicon_ar").object
    }

    /// A template string by key, or the key itself if missing (visible in testing, never crashes).
    func template(_ key: String) -> String { templates[key] as? String ?? key }

    func narrationText(_ key: String) -> String { narration[key] as? String ?? key }

    /// The keys of the top-level JSON object, in the order they are written in the file.
    static func topLevelKeys(in data: Data) -> [String] {
        var keys: [String] = []
        var depth = 0
        var inString = false
        var escaped = false
        var current = ""
        var lastString: String?
        for byte in data {
            let char = Character(UnicodeScalar(byte))
            if inString {
                if escaped { escaped = false; current.append(char); continue }
                if char == "\\" { escaped = true; continue }
                if char == "\"" { inString = false; lastString = current; continue }
                current.append(char)
                continue
            }
            switch char {
            case "\"": inString = true; current = ""
            case "{", "[": depth += 1
            case "}", "]": depth -= 1
            case ":": if depth == 1, let key = lastString { keys.append(key) }
            default: break
            }
            if char != ":" && char != "\"" && !char.isWhitespace { lastString = nil }
        }
        return keys
    }
}
