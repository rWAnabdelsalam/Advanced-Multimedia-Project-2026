import CoreGraphics
import Foundation

/// One piece of text Vision found, with its four corners in pixels (origin at the top-left).
struct TextPiece: Sendable {
    let text: String
    let confidence: Float
    let topLeft: CGPoint
    let topRight: CGPoint
    let bottomLeft: CGPoint
    let bottomRight: CGPoint
}

/// Joins Vision's text pieces into the printed rows of the report.
///
/// Vision returns each table column separately ("Sodium", "118", "mmol/L", "135 - 145"), but the
/// web version's parser (built on Tesseract) expects one row per line: "Sodium 118 mmol/L 135 - 145".
/// Phone photos are often tilted, so pieces of one row sit at different heights. We measure the
/// tilt from the text itself, straighten the positions, then group pieces that share a row.
enum RowBuilder {
    /// Pieces whose straightened centers are closer than this fraction of the text height share a row.
    static let sameRowTolerance: CGFloat = 0.5

    static func rows(from pieces: [TextPiece], imageSize: CGSize) -> [OCRLine] {
        guard !pieces.isEmpty, imageSize.width > 0, imageSize.height > 0 else { return [] }
        let angle = tilt(of: pieces)
        let cosA = cos(angle), sinA = sin(angle)

        struct Placed { let piece: TextPiece; let x: CGFloat; let y: CGFloat; let height: CGFloat }
        let placed = pieces.map { piece -> Placed in
            let cx = (piece.topLeft.x + piece.topRight.x + piece.bottomLeft.x + piece.bottomRight.x) / 4
            let cy = (piece.topLeft.y + piece.topRight.y + piece.bottomLeft.y + piece.bottomRight.y) / 4
            // Rotate by -angle so that rows become horizontal.
            return Placed(piece: piece,
                          x: cosA * cx + sinA * cy,
                          y: -sinA * cx + cosA * cy,
                          height: max(1, hypot(piece.bottomLeft.x - piece.topLeft.x, piece.bottomLeft.y - piece.topLeft.y)))
        }

        var groups: [[Placed]] = []
        for item in placed.sorted(by: { $0.y < $1.y }) {
            if let index = groups.lastIndex(where: { group in
                let rowY = group.map(\.y).reduce(0, +) / CGFloat(group.count)
                let rowHeight = group.map(\.height).min() ?? item.height
                return abs(item.y - rowY) <= sameRowTolerance * min(rowHeight, item.height)
            }) {
                groups[index].append(item)
            } else {
                groups.append([item])
            }
        }

        return groups.enumerated().map { index, group in
            let ordered = group.sorted { $0.x < $1.x }.map(\.piece)
            let allPoints = ordered.flatMap { [$0.topLeft, $0.topRight, $0.bottomLeft, $0.bottomRight] }
            let minX = allPoints.map(\.x).min() ?? 0, maxX = allPoints.map(\.x).max() ?? 0
            let minY = allPoints.map(\.y).min() ?? 0, maxY = allPoints.map(\.y).max() ?? 0
            // Like the web version: the row's confidence is the lowest among pieces with digits,
            // because the number is what matters.
            let withDigits = ordered.filter { $0.text.contains(where: \.isNumber) }
            let confidence = (withDigits.isEmpty ? ordered : withDigits).map(\.confidence).min() ?? 0
            return OCRLine(
                index: index,
                text: ordered.map(\.text).joined(separator: " "),
                confidence: confidence,
                boundingBox: CGRect(x: minX / imageSize.width, y: minY / imageSize.height,
                                    width: (maxX - minX) / imageSize.width, height: (maxY - minY) / imageSize.height)
            )
        }
    }

    /// The page tilt in radians, found like the web version's deskew: try every angle from -6° to +6°
    /// in 0.25° steps and keep the one where the most pieces line up into shared rows.
    /// (Vision's boxes don't reliably carry the tilt themselves, so we measure it from their positions.)
    static func tilt(of pieces: [TextPiece]) -> CGFloat {
        let centers = pieces.map { piece in
            CGPoint(x: (piece.topLeft.x + piece.topRight.x + piece.bottomLeft.x + piece.bottomRight.x) / 4,
                    y: (piece.topLeft.y + piece.topRight.y + piece.bottomLeft.y + piece.bottomRight.y) / 4)
        }
        let heights = pieces.map { max(1, hypot($0.bottomLeft.x - $0.topLeft.x, $0.bottomLeft.y - $0.topLeft.y)) }
        var best: (angle: CGFloat, score: Int) = (0, -1)
        for step in -24...24 {
            let angle = CGFloat(step) * 0.25 * .pi / 180
            let ys = centers.map { -sin(angle) * $0.x + cos(angle) * $0.y }
            var score = 0
            for i in ys.indices {
                for j in ys.indices where j > i && abs(ys[i] - ys[j]) <= 0.25 * min(heights[i], heights[j]) {
                    score += 1
                }
            }
            // Prefer the smallest tilt when scores tie.
            if score > best.score || (score == best.score && abs(angle) < abs(best.angle)) {
                best = (angle, score)
            }
        }
        return best.angle
    }
}
