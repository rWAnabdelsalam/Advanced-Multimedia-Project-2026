import CoreGraphics
import Foundation

/// Rejects photos that are too small, blurry, dark or washed out, before reading them:
/// a port of the web version's `quality.py`. OCR on a bad photo gives wrong numbers, so it's safer
/// to ask for a new photo.
struct PhotoQuality: Equatable, Codable, Sendable {
    enum Problem: String, Codable, Sendable, CaseIterable {
        case small, blurry, dark, bright
    }

    let problems: [Problem]
    /// Variance of the Laplacian (higher = sharper).
    let sharpness: Double
    /// Mean gray level, 0 (black) to 255 (white).
    let brightness: Double
    let width: Int
    let height: Int

    var isOK: Bool { problems.isEmpty }

    /// Below this many pixels on the short side, letters are too tiny to read.
    static let minimumSide = 600
    /// Below this the photo is blurry.
    static let minimumSharpness = 40.0
    /// Below this mean gray level the photo is too dark.
    static let minimumBrightness = 60.0
    /// The darkest 0.1% of pixels must be darker than this (real ink). A clean white scan has black
    /// text, so it passes; only washed-out text (flash glare) fails.
    static let maximumInk = 150.0
    /// Photos are measured at this width so big and small photos are judged the same way.
    static let measureWidth = 1000

    static func check(_ image: CGImage) -> PhotoQuality {
        // Brightness and ink use the full photo (shrinking blends thin strokes into white);
        // only sharpness is measured at 1000 px wide, like the web version.
        let full = grayPixels(image, width: image.width, height: image.height)
        let brightness = full.reduce(0.0) { $0 + Double($1) } / max(Double(full.count), 1)
        let ink = percentile(full, 0.1)
        let width = measureWidth
        let height = max(1, Int((Double(image.height) * Double(width) / Double(image.width)).rounded()))
        let sharpness = laplacianVariance(grayPixels(image, width: width, height: height), width: width, height: height)

        var problems: [Problem] = []
        if min(image.width, image.height) < minimumSide { problems.append(.small) }
        if sharpness < minimumSharpness { problems.append(.blurry) }
        if brightness < minimumBrightness { problems.append(.dark) }
        if ink > maximumInk { problems.append(.bright) }
        return PhotoQuality(problems: problems, sharpness: sharpness, brightness: brightness,
                            width: image.width, height: image.height)
    }

    /// The image as 8-bit gray pixels at the given size.
    private static func grayPixels(_ image: CGImage, width: Int, height: Int) -> [UInt8] {
        var pixels = [UInt8](repeating: 255, count: width * height)
        pixels.withUnsafeMutableBytes { buffer in
            guard let context = CGContext(data: buffer.baseAddress, width: width, height: height, bitsPerComponent: 8,
                                          bytesPerRow: width, space: CGColorSpaceCreateDeviceGray(),
                                          bitmapInfo: CGImageAlphaInfo.none.rawValue) else { return }
            context.interpolationQuality = .medium
            context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
        }
        return pixels
    }

    /// Variance of the 4-neighbour Laplacian (the edge detector OpenCV's `cv2.Laplacian` uses by default).
    /// Sharp text has strong edges, so the values spread widely.
    private static func laplacianVariance(_ gray: [UInt8], width: Int, height: Int) -> Double {
        guard width > 2, height > 2 else { return 0 }
        var sum = 0.0, sumSquares = 0.0, n = 0.0
        for y in 1..<(height - 1) {
            let row = y * width
            for x in 1..<(width - 1) {
                let i = row + x
                let value = Double(gray[i - 1]) + Double(gray[i + 1]) + Double(gray[i - width]) + Double(gray[i + width])
                    - 4 * Double(gray[i])
                sum += value
                sumSquares += value * value
                n += 1
            }
        }
        let mean = sum / n
        return sumSquares / n - mean * mean
    }

    /// The gray level below which `percent`% of pixels fall.
    private static func percentile(_ gray: [UInt8], _ percent: Double) -> Double {
        var histogram = [Int](repeating: 0, count: 256)
        for value in gray { histogram[Int(value)] += 1 }
        let target = Int((Double(gray.count) * percent / 100).rounded(.up))
        var seen = 0
        for (level, count) in histogram.enumerated() {
            seen += count
            if seen >= max(target, 1) { return Double(level) }
        }
        return 255
    }
}
