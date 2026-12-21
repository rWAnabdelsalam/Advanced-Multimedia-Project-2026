import SwiftUI

/// The web version's design tokens (frontend/tailwind.config.js), so both apps look like one product.
enum Theme {
    static let primary = Color(red: 0x0F / 255, green: 0x76 / 255, blue: 0x6E / 255)   // medical teal
    static let normal = Color(red: 0x2E / 255, green: 0x9E / 255, blue: 0x6B / 255)    // normal values
    static let edge = Color(red: 0xD4 / 255, green: 0x9A / 255, blue: 0x2A / 255)      // near the edge
    static let abnormal = Color(red: 0xD1 / 255, green: 0x49 / 255, blue: 0x5B / 255)  // low or high

    /// How a result looks: color, icon and label. Never color alone (the icon and words carry it too).
    enum Tone {
        case normal, edge, abnormal

        var color: Color {
            switch self {
            case .normal: Theme.normal
            case .edge: Theme.edge
            case .abnormal: Theme.abnormal
            }
        }
    }

    static func tone(of result: MarkerResult) -> Tone {
        if result.status != .normal { return .abnormal }
        return result.nearEdge ? .edge : .normal
    }

    static func statusLabel(of result: MarkerResult) -> LocalizedStringKey {
        switch result.status {
        case .low: "status.low"
        case .high: "status.high"
        case .normal: result.nearEdge ? "status.edge" : "status.normal"
        }
    }

    static func statusIcon(of result: MarkerResult) -> String {
        switch result.status {
        case .low: "arrow.down.circle.fill"
        case .high: "arrow.up.circle.fill"
        case .normal: result.nearEdge ? "exclamationmark.circle.fill" : "checkmark.circle.fill"
        }
    }

    /// A number without useless decimals: 13.0 -> "13", 4.256 -> "4.26".
    static func number(_ value: Double) -> String {
        value.rounded() == value ? String(Int(value)) : String(format: "%.2f", value)
            .replacingOccurrences(of: #"\.?0+$"#, with: "", options: .regularExpression)
    }

    /// "13.5 – 17.5", "< 200" or "> 40".
    static func rangeText(low: Double?, high: Double?) -> String {
        switch (low, high) {
        case let (low?, high?): "\(number(low)) – \(number(high))"
        case let (nil, high?): "< \(number(high))"
        case let (low?, nil): "> \(number(low))"
        case (nil, nil): ""
        }
    }
}
