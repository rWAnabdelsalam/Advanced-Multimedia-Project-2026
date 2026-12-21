import UIKit

/// Gets a photo ready for text recognition.
enum ImagePreparation {
    /// Longest side we keep. Report text stays sharp at this size, and huge photos don't waste memory.
    static let maxDimension: CGFloat = 4000

    /// Redraws the photo upright (camera photos are often stored rotated, with a flag saying so),
    /// so the text and the boxes we draw over it line up. Returns nil if the image has no pixels.
    static func upright(_ image: UIImage) -> UIImage? {
        guard image.size.width > 0, image.size.height > 0 else { return nil }
        let scale = min(1, maxDimension / max(image.size.width, image.size.height))
        let size = CGSize(width: (image.size.width * scale).rounded(), height: (image.size.height * scale).rounded())

        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        let result = UIGraphicsImageRenderer(size: size, format: format).image { _ in
            image.draw(in: CGRect(origin: .zero, size: size))
        }
        return result.cgImage == nil ? nil : result
    }
}
