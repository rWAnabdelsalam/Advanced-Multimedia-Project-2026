import CoreGraphics

/// One line of text that Vision read from the photo.
///
/// Later milestones keep a reference to `index` for every extracted result, so the app can always
/// show (and check) the exact line a value came from.
struct OCRLine: Identifiable, Equatable, Sendable {
    /// Position in the list Vision returned. Stable for the lifetime of one scanned photo.
    let index: Int
    let text: String
    /// Vision's confidence for this line, from 0 to 1.
    let confidence: Float
    /// Where the line sits in the photo, as fractions of its width and height (0...1), measured from the top-left.
    let boundingBox: CGRect

    var id: Int { index }
}
