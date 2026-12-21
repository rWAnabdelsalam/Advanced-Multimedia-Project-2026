// Trims the recording to where the app is on screen, re-encodes it as a small H.264 mp4, and makes a GIF.
// Uses only AVFoundation and ImageIO (no ffmpeg needed).
// Usage: swift make_gif.swift <raw.mp4> <demo.mp4> <demo.gif> <start seconds> <end seconds>
import AVFoundation
import Foundation
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
guard args.count == 6, let start = Double(args[4]), let end = Double(args[5]) else {
    fatalError("usage: make_gif.swift raw.mp4 demo.mp4 demo.gif start end")
}
let source = AVURLAsset(url: URL(fileURLWithPath: args[1]))
let duration = min(end, try await source.load(.duration).seconds)
let range = CMTimeRange(start: CMTime(seconds: start, preferredTimescale: 600),
                        end: CMTime(seconds: duration, preferredTimescale: 600))

// mp4: H.264, 1280 px on the long side keeps it small for GitHub and LinkedIn.
let mp4 = URL(fileURLWithPath: args[2])
try? FileManager.default.removeItem(at: mp4)
guard let export = AVAssetExportSession(asset: source, presetName: AVAssetExportPreset1280x720) else { fatalError("no export") }
export.timeRange = range
try await export.export(to: mp4, as: .mp4)

// GIF: 6 frames per second, 320 px wide (README preview; the mp4 is the full-quality version).
let generator = AVAssetImageGenerator(asset: source)
generator.appliesPreferredTrackTransform = true
generator.maximumSize = CGSize(width: 320, height: 0)
generator.requestedTimeToleranceBefore = .zero
generator.requestedTimeToleranceAfter = .zero
let fps = 6.0
let times = stride(from: start, to: duration, by: 1 / fps).map { CMTime(seconds: $0, preferredTimescale: 600) }
guard let gif = CGImageDestinationCreateWithURL(URL(fileURLWithPath: args[3]) as CFURL, UTType.gif.identifier as CFString, times.count, nil)
else { fatalError("no gif") }
CGImageDestinationSetProperties(gif, [kCGImagePropertyGIFDictionary: [kCGImagePropertyGIFLoopCount: 0]] as CFDictionary)
let frame = [kCGImagePropertyGIFDictionary: [kCGImagePropertyGIFDelayTime: 1 / fps]] as CFDictionary
for time in times {
    let image = try await generator.image(at: time).image
    CGImageDestinationAddImage(gif, image, frame)
}
guard CGImageDestinationFinalize(gif) else { fatalError("gif failed") }
print("mp4 \(Int(duration - start)) s, gif \(times.count) frames")
