// Builds the two Lab Fahmi videos from the recorded app footage, website stills, the Gemini voice clip and
// the original music track, with no third-party tools (AVFoundation, CoreGraphics, AppKit text for Arabic).
//
//   demo.mp4      ~20 s, iPhone app only (also demo.gif for the README)
//   linkedin.mp4  ~55 s, the website and then the iPhone app
//
// Usage (from ios/): swift media/make_videos.swift <footage dir> <web stills dir> <voice.wav> <music.wav> <out dir>
// The footage dir comes from record_demo.sh (app.mp4 + *.time marks). Format: 1080x1350 (4:5), 30 fps, H.264 + AAC.
import AppKit
import AVFoundation
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
let footage = URL(fileURLWithPath: args[1]), web = URL(fileURLWithPath: args[2])
let voiceURL = URL(fileURLWithPath: args[3]), musicURL = URL(fileURLWithPath: args[4])
let out = URL(fileURLWithPath: args[5])
let W = 1080.0, H = 1350.0, fps = 30.0

// MARK: Palette (from the app icon) and text

func rgb(_ hex: Int, _ a: CGFloat = 1) -> NSColor {
    NSColor(srgbRed: CGFloat(hex >> 16 & 255) / 255, green: CGFloat(hex >> 8 & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: a)
}
let ink = rgb(0x0E3628), mint = rgb(0x3BB387), soft = rgb(0x2F6B57)

/// Draws centered text whose top edge is `top` (measured from the top of the frame); returns its height.
@discardableResult
func text(_ string: String, _ size: CGFloat, _ weight: NSFont.Weight = .bold, color: NSColor = ink,
          top: Double, width: Double = 940, alpha: Double = 1, rtl: Bool = false) -> Double {
    let style = NSMutableParagraphStyle()
    style.alignment = .center
    style.lineSpacing = size * 0.12
    style.baseWritingDirection = rtl ? .rightToLeft : .leftToRight
    let attributed = NSAttributedString(string: string, attributes: [
        .font: NSFont.systemFont(ofSize: size, weight: weight),
        .foregroundColor: color.withAlphaComponent(color.alphaComponent * alpha), .paragraphStyle: style])
    let height = ceil(attributed.boundingRect(with: CGSize(width: width, height: 2000),
                                              options: [.usesLineFragmentOrigin, .usesFontLeading]).height)
    attributed.draw(with: CGRect(x: (W - width) / 2, y: H - top - height, width: width, height: height),
                    options: [.usesLineFragmentOrigin, .usesFontLeading])
    return height
}

/// A rectangle given from the top-left, in CoreGraphics' bottom-left coordinates.
func box(_ x: Double, _ top: Double, _ w: Double, _ h: Double) -> CGRect { CGRect(x: x, y: H - top - h, width: w, height: h) }

func ease(_ p: Double) -> Double { let x = min(1, max(0, p)); return x * x * (3 - 2 * x) }

func loadImage(_ url: URL) -> CGImage {
    guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
          let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { fatalError("can't read \(url.path)") }
    return image
}

// MARK: Inputs

func mark(_ name: String) -> Double {
    let read = { (n: String) in Double((try? String(contentsOf: footage.appendingPathComponent("\(n).time"), encoding: .utf8))?
        .trimmingCharacters(in: .whitespacesAndNewlines) ?? "") }
    guard let t = read(name), let start = read("record_start") else { fatalError("missing mark \(name)") }
    return t - start
}
let icon = loadImage(URL(fileURLWithPath: "LabFahmi/Resources/Assets.xcassets/AppIcon.appiconset/AppIcon.png"))  // run from ios/
let appVideo = AVURLAsset(url: footage.appendingPathComponent("app.mp4"))
let generator = AVAssetImageGenerator(asset: appVideo)
generator.appliesPreferredTrackTransform = true
generator.requestedTimeToleranceBefore = CMTime(value: 1, timescale: 60)
generator.requestedTimeToleranceAfter = CMTime(value: 1, timescale: 60)
var lastFrame: (Double, CGImage)?
func appFrame(at seconds: Double) -> CGImage {
    if let (t, image) = lastFrame, abs(t - seconds) < 1 / 120 { return image }
    guard let image = try? generator.copyCGImage(at: CMTime(seconds: seconds, preferredTimescale: 600), actualTime: nil)
    else { return lastFrame?.1 ?? icon }
    lastFrame = (seconds, image)
    return image
}

// MARK: Scenes

enum Visual {
    case card                                          // text only
    case logo                                          // app icon above the text
    case phone(from: Double, to: Double)               // app footage, source seconds mapped onto the scene
    case browser(String)                               // a website still in a browser window
}
struct Scene {
    var length: Double
    var visual: Visual
    var arabic: String
    var english: String
    var big = false
    var chip: String? = nil
    var lines: [String] = []
}

func background(_ ctx: CGContext, _ t: Double) {
    let colors = [rgb(0xF3F8F5).cgColor, rgb(0xDDEEE6).cgColor] as CFArray
    let gradient = CGGradient(colorsSpace: CGColorSpace(name: CGColorSpace.sRGB), colors: colors, locations: [0, 1])!
    ctx.drawLinearGradient(gradient, start: CGPoint(x: 0, y: H), end: CGPoint(x: W, y: 0), options: [])
    // Two soft mint glows drifting slowly.
    for (i, base) in [(0.15, 0.2), (0.9, 0.85)].enumerated() {
        let x = W * (base.0 + 0.03 * sin(t * 0.3 + Double(i))), y = H * (1 - base.1 + 0.02 * cos(t * 0.25 + Double(i)))
        let glow = CGGradient(colorsSpace: CGColorSpace(name: CGColorSpace.sRGB),
                              colors: [rgb(0x3BB387, 0.22).cgColor, rgb(0x3BB387, 0).cgColor] as CFArray, locations: [0, 1])!
        ctx.drawRadialGradient(glow, startCenter: CGPoint(x: x, y: y), startRadius: 0,
                               endCenter: CGPoint(x: x, y: y), endRadius: 520, options: [])
    }
}

func roundedImage(_ ctx: CGContext, _ image: CGImage, in rect: CGRect, radius: Double, shadow: Bool = true) {
    let path = CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
    if shadow {
        ctx.saveGState()
        ctx.setShadow(offset: CGSize(width: 0, height: -18), blur: 50, color: rgb(0x0E3628, 0.28).cgColor)
        ctx.addPath(path); ctx.setFillColor(NSColor.white.cgColor); ctx.fillPath()
        ctx.restoreGState()
    }
    ctx.saveGState()
    ctx.addPath(path); ctx.clip()
    ctx.interpolationQuality = .high
    ctx.draw(image, in: rect)
    ctx.restoreGState()
}

/// Caption block at the top: optional chip, Arabic line (main), English line under it. Returns its bottom.
func caption(_ scene: Scene, alpha: Double, rise: Double, top: Double = 96) -> Double {
    var y = top + rise
    if let chip = scene.chip {
        let font = NSFont.systemFont(ofSize: 26, weight: .semibold)
        let width = (chip as NSString).size(withAttributes: [.font: font]).width + 44
        let ctx = NSGraphicsContext.current!.cgContext
        ctx.setFillColor(rgb(0x3BB387, 0.16 * alpha).cgColor)
        ctx.addPath(CGPath(roundedRect: box((W - width) / 2, y, width, 48), cornerWidth: 24, cornerHeight: 24, transform: nil))
        ctx.fillPath()
        text(chip, 26, .semibold, color: soft, top: y + 8, alpha: alpha)
        y += 72
    }
    y += text(scene.arabic, scene.big ? 74 : 58, .bold, top: y, alpha: alpha, rtl: true) + 14
    y += text(scene.english, scene.big ? 34 : 30, .medium, color: soft, top: y, width: 880, alpha: alpha)
    return y
}

func draw(_ scene: Scene, at t: Double, in ctx: CGContext) {
    let p = t / scene.length
    let fade = ease(t / 0.4) * ease((scene.length - t) / 0.35)
    let textAlpha = ease((t - 0.1) / 0.5) * ease((scene.length - t) / 0.35)
    let rise = 24 * (1 - ease((t - 0.1) / 0.5))
    ctx.setAlpha(fade)
    switch scene.visual {
    case .card:
        let top = scene.lines.isEmpty ? 470.0 : 200
        let bottom = caption(scene, alpha: textAlpha, rise: rise, top: top)
        var y = bottom + 70
        for (i, line) in scene.lines.enumerated() {
            let a = ease((t - 0.6 - Double(i) * 0.7) / 0.5) * ease((scene.length - t) / 0.35)
            ctx.setFillColor(rgb(0x3BB387, a).cgColor)
            ctx.fillEllipse(in: box(90, y + 14, 16, 16))
            let h = text(line, 34, .medium, color: ink, top: y, width: 820, alpha: a)
            y += h + 42
        }
    case .logo:
        let size = 230.0, s = 0.92 + 0.08 * ease(t / 0.6)
        roundedImage(ctx, icon, in: box((W - size * s) / 2, 330 + (1 - s) * size / 2, size * s, size * s), radius: size * s * 0.22)
        _ = caption(scene, alpha: textAlpha, rise: rise, top: 640)
    case let .phone(from, to):
        let bottom = caption(scene, alpha: textAlpha, rise: rise)
        let image = appFrame(at: from + (to - from) * p)
        let top = max(bottom + 44, 330.0)
        let h = H - top - 40, w = h * Double(image.width) / Double(image.height)
        let scale = 1 + 0.03 * p
        let rect = box((W - w * scale) / 2, top, w * scale, h * scale)
        // Phone body: dark bezel around the screen.
        let bezel = rect.insetBy(dx: -14, dy: -14)
        ctx.saveGState()
        ctx.setShadow(offset: CGSize(width: 0, height: -24), blur: 60, color: rgb(0x0E3628, 0.35).cgColor)
        ctx.addPath(CGPath(roundedRect: bezel, cornerWidth: w * 0.16, cornerHeight: w * 0.16, transform: nil))
        ctx.setFillColor(rgb(0x14201B).cgColor); ctx.fillPath()
        ctx.restoreGState()
        roundedImage(ctx, image, in: rect, radius: w * 0.13, shadow: false)
    case let .browser(name):
        let bottom = caption(scene, alpha: textAlpha, rise: rise, top: 150)
        let image = loadImage(web.appendingPathComponent(name))
        let w = 980.0, h = w * Double(image.height) / Double(image.width), bar = 52.0
        let top = max(bottom + 70, (H - h - bar) / 2 + 120)
        let frame = box((W - w) / 2, top, w, h + bar)
        ctx.saveGState()
        ctx.setShadow(offset: CGSize(width: 0, height: -20), blur: 56, color: rgb(0x0E3628, 0.28).cgColor)
        ctx.addPath(CGPath(roundedRect: frame, cornerWidth: 22, cornerHeight: 22, transform: nil))
        ctx.setFillColor(rgb(0xF6F7F6).cgColor); ctx.fillPath()
        ctx.restoreGState()
        for (i, color) in [0xEC6A5E, 0xF4BF4F, 0x61C554].enumerated() {
            ctx.setFillColor(rgb(color).cgColor)
            ctx.fillEllipse(in: box((W - w) / 2 + 24 + Double(i) * 24, top + 19, 14, 14))
        }
        ctx.setFillColor(NSColor.white.cgColor)
        ctx.addPath(CGPath(roundedRect: box(W / 2 - 170, top + 11, 340, 30), cornerWidth: 15, cornerHeight: 15, transform: nil))
        ctx.fillPath()
        text("labfahmi.pages.dev", 18, .regular, color: rgb(0x55615C), top: top + 15, width: 340)
        // Slow push-in on the page, clipped to the window.
        ctx.saveGState()
        let page = box((W - w) / 2, top + bar, w, h)
        ctx.addPath(CGPath(roundedRect: page, cornerWidth: 22, cornerHeight: 22, transform: nil)); ctx.clip()
        let z = 1 + 0.07 * ease(p)
        ctx.interpolationQuality = .high
        ctx.draw(image, in: CGRect(x: page.midX - w * z / 2, y: page.maxY - h * z, width: w * z, height: h * z))
        ctx.restoreGState()
    }
    ctx.setAlpha(1)
}

// MARK: Rendering

func render(_ scenes: [Scene], to url: URL, voiceAt: Double, voiceLength: Double, gif: URL?) async throws {
    let total = scenes.reduce(0) { $0 + $1.length }
    let silent = url.deletingPathExtension().appendingPathExtension("video.mp4")
    try? FileManager.default.removeItem(at: silent)
    let writer = try AVAssetWriter(outputURL: silent, fileType: .mp4)
    let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
        AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
        AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 5_000_000,
                                          AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel]])
    let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
        kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H])
    writer.add(input)
    writer.startWriting()
    writer.startSession(atSourceTime: .zero)

    var gifFrames: [CGImage] = []
    let frames = Int(total * fps)
    for f in 0..<frames {
        let time = Double(f) / fps
        var start = 0.0
        var current = scenes[0]
        for scene in scenes { if time < start + scene.length { current = scene; break }; start += scene.length }
        while !input.isReadyForMoreMediaData { usleep(2000) }
        var buffer: CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &buffer)
        guard let pixels = buffer else { fatalError("no pixel buffer") }
        CVPixelBufferLockBaseAddress(pixels, [])
        let ctx = CGContext(data: CVPixelBufferGetBaseAddress(pixels), width: Int(W), height: Int(H), bitsPerComponent: 8,
                            bytesPerRow: CVPixelBufferGetBytesPerRow(pixels), space: CGColorSpace(name: CGColorSpace.sRGB)!,
                            bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
        NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
        background(ctx, time)
        draw(current, at: time - start, in: ctx)
        if gif != nil, f % 4 == 0, let image = ctx.makeImage() { gifFrames.append(image) }
        CVPixelBufferUnlockBaseAddress(pixels, [])
        adaptor.append(pixels, withPresentationTime: CMTime(value: CMTimeValue(f), timescale: CMTimeScale(fps)))
    }
    input.markAsFinished()
    await writer.finishWriting()
    guard writer.status == .completed else { fatalError("video: \(String(describing: writer.error))") }

    // Audio: music, ducked under the Gemini voice clip.
    let audio = url.deletingPathExtension().appendingPathExtension("audio.m4a")
    try? FileManager.default.removeItem(at: audio)
    try mix(total: total, voiceAt: voiceAt, voiceLength: voiceLength, to: audio)

    try? FileManager.default.removeItem(at: url)
    try await remux(video: silent, audio: audio, to: url)
    try? FileManager.default.removeItem(at: silent)
    try? FileManager.default.removeItem(at: audio)

    if let gif {
        let destination = CGImageDestinationCreateWithURL(gif as CFURL, UTType.gif.identifier as CFString, gifFrames.count, nil)!
        CGImageDestinationSetProperties(destination, [kCGImagePropertyGIFDictionary: [kCGImagePropertyGIFLoopCount: 0]] as CFDictionary)
        let small = CGContext(data: nil, width: 360, height: 450, bitsPerComponent: 8, bytesPerRow: 0,
                              space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
        small.interpolationQuality = .high
        for frame in gifFrames {
            small.draw(frame, in: CGRect(x: 0, y: 0, width: 360, height: 450))
            CGImageDestinationAddImage(destination, small.makeImage()!,
                                       [kCGImagePropertyGIFDictionary: [kCGImagePropertyGIFDelayTime: 4 / fps]] as CFDictionary)
        }
        guard CGImageDestinationFinalize(destination) else { fatalError("gif") }
    }
    print("wrote \(url.lastPathComponent): \(String(format: "%.1f", total)) s")
}

/// Copies the H.264 video and AAC audio samples, unchanged, into one mp4.
func remux(video: URL, audio: URL, to url: URL) async throws {
    let writer = try AVAssetWriter(outputURL: url, fileType: .mp4)
    var pairs: [(AVAssetReader, AVAssetReaderTrackOutput, AVAssetWriterInput)] = []
    for (file, type) in [(video, AVMediaType.video), (audio, .audio)] {
        let asset = AVURLAsset(url: file)
        let track = try await asset.loadTracks(withMediaType: type)[0]
        let reader = try AVAssetReader(asset: asset)
        let output = AVAssetReaderTrackOutput(track: track, outputSettings: nil)
        reader.add(output)
        let hint = try await track.load(.formatDescriptions).first
        let input = AVAssetWriterInput(mediaType: type, outputSettings: nil, sourceFormatHint: hint)
        input.expectsMediaDataInRealTime = false
        writer.add(input)
        pairs.append((reader, output, input))
    }
    writer.startWriting()
    writer.startSession(atSourceTime: .zero)
    // Feed both tracks in turns: the writer interleaves them and stalls if one track runs far ahead.
    pairs.forEach { $0.0.startReading() }
    var done = [false, false]
    while done.contains(false) {
        for (i, (_, output, input)) in pairs.enumerated() where !done[i] && input.isReadyForMoreMediaData {
            if let sample = output.copyNextSampleBuffer() { input.append(sample) } else { input.markAsFinished(); done[i] = true }
        }
        usleep(200)
    }
    await writer.finishWriting()
    guard writer.status == .completed else { fatalError("remux: \(String(describing: writer.error))") }
}

func samples(_ url: URL) throws -> (rate: Double, channels: [[Float]]) {
    let file = try AVAudioFile(forReading: url)
    let buffer = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(file.length))!
    try file.read(into: buffer)
    let n = Int(buffer.frameLength)
    let channels = (0..<Int(buffer.format.channelCount)).map { c in Array(UnsafeBufferPointer(start: buffer.floatChannelData![c], count: n)) }
    return (file.processingFormat.sampleRate, channels)
}

func mix(total: Double, voiceAt: Double, voiceLength: Double, to url: URL) throws {
    let rate = 44100.0, count = Int(total * rate)
    let music = try samples(musicURL), voice = try samples(voiceURL)
    let format = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 2)!
    let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(count))!
    buffer.frameLength = AVAudioFrameCount(count)
    let voicePeak = max(0.01, voice.channels[0].map(abs).max() ?? 1)
    for i in 0..<count {
        let t = Double(i) / rate
        let inVoice = t - voiceAt
        // Music sits under everything, dips while the voice speaks, fades in and out.
        let duck = inVoice > -0.4 && inVoice < voiceLength + 0.4 ? 0.28 : 1.0
        let fade = min(1, t / 1.0, (total - t) / 1.8)
        let m = 0.6 * duck * max(0, fade)
        var v: Float = 0
        if inVoice >= 0, inVoice < voiceLength {
            let x = inVoice * voice.rate, j = Int(x)
            if j + 1 < voice.channels[0].count {
                let frac = Float(x - Double(j))
                let edge = min(1, inVoice / 0.05, (voiceLength - inVoice) / 0.4)
                v = (voice.channels[0][j] * (1 - frac) + voice.channels[0][j + 1] * frac) / voicePeak * 0.85 * Float(edge)
            }
        }
        for c in 0..<2 {
            let src = music.channels[min(c, music.channels.count - 1)]
            let s = i < src.count ? src[i] * Float(m) : 0
            buffer.floatChannelData![c][i] = max(-0.98, min(0.98, s + v))
        }
    }
    let file = try AVAudioFile(forWriting: url, settings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: rate,
                                                           AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: 192_000])
    try file.write(from: buffer)
}

// MARK: The two edits

let picked = mark("t1_picked"), processing = mark("t2_processing"), results = mark("t3_results")
let source = mark("t5_source"), speak = mark("t7_speak")

let appScenes: [Scene] = [
    Scene(length: 3.2, visual: .phone(from: picked - 7, to: picked + 2),
          arabic: "صوّر ورقة التحاليل", english: "Snap a photo of your lab report"),
    Scene(length: 2.9, visual: .phone(from: processing, to: processing + 5.5),
          arabic: "بيتأكد إن الصورة واضحة، ويقرا كل رقم", english: "Checks the photo, then reads every value on the phone"),
    Scene(length: 3.2, visual: .phone(from: results, to: results + 6),
          arabic: "كل رقم: طبيعي ولا لأ", english: "Every value checked against its normal range"),
    Scene(length: 3.8, visual: .phone(from: source - 14, to: source - 2),
          arabic: "مش متأكد من رقم؟ بيقولك تتأكد", english: "Unsure of a reading? It asks you to check"),
]
func voiceScene(_ length: Double) -> Scene {
    Scene(length: length, visual: .phone(from: speak + 0.5, to: speak + 0.5 + length),
          arabic: "وبيشرحهولك بالمصري، بصوت", english: "Then explains it out loud, in Egyptian Arabic")
}
let ending = Scene(length: 3.6, visual: .logo, arabic: "شرح بسيط، مش تشخيص.",
                   english: "Lab Fahmi · explains your results, never diagnoses")

// Short demo: app only.
let demo: [Scene] = [Scene(length: 2.4, visual: .logo, arabic: "لاب فاهمي", english: "Your blood test, explained · now on iPhone")]
    + appScenes + [voiceScene(5.5), ending]
let demoVoiceAt = demo.prefix(5).reduce(0) { $0 + $1.length } + 0.5

// LinkedIn: the problem, the website, then the iPhone app.
let linkedin: [Scene] = [
    Scene(length: 3.6, visual: .card, arabic: "ورقة التحاليل بتوصلك قبل ما تشوف الدكتور بأيام",
          english: "Your lab results reach you days before your doctor does", big: true),
    Scene(length: 3.2, visual: .card, arabic: "ومكتوبة بإنجليزي طبي صعب تفهمه",
          english: "…written in medical English that is hard to understand", big: true),
    Scene(length: 3.0, visual: .logo, arabic: "حلّينالك المشكلة!", english: "Meet Lab Fahmi"),
    Scene(length: 3.4, visual: .browser("1_home.jpg"), arabic: "بدأنا بموقع ويب", english: "It started as a website",
          chip: "الويب · Web"),
    Scene(length: 3.2, visual: .browser("3_processing.jpg"), arabic: "بينضّف الصورة ويقرا كل رقم",
          english: "It cleans up the photo and reads every number", chip: "الويب · Web"),
    Scene(length: 3.4, visual: .browser("4_results.jpg"), arabic: "ويقولك إيه اللي محتاج انتباه",
          english: "Flags what needs your attention", chip: "الويب · Web"),
    Scene(length: 3.4, visual: .browser("5_card.jpg"), arabic: "وكل تحليل يعني إيه، بكلام بسيط",
          english: "And explains every test in plain words", chip: "الويب · Web"),
    Scene(length: 2.8, visual: .card, arabic: "ودلوقتي، على الآيفون", english: "Now a native iPhone app, built in Swift", big: true),
] + appScenes.map { var s = $0; s.chip = "iPhone"; return s } + [
    { var s = voiceScene(7); s.chip = "iPhone"; return s }(),
    Scene(length: 7.0, visual: .card, arabic: "من جوّه", english: "Under the hood", lines: [
        "Apple Vision reads the photo on the iPhone. The photo never leaves it.",
        "A Swift rules engine gives the same answers as the web version, word for word, on 30 reports.",
        "Tested end to end on 30 synthetic reports: 96.3% of values read exactly.",
    ]),
    ending,
]
let linkedinVoiceAt = linkedin.prefix(12).reduce(0) { $0 + $1.length } + 0.5

try FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)
try await render(demo, to: out.appendingPathComponent("demo.mp4"), voiceAt: demoVoiceAt, voiceLength: 5.0,
                 gif: out.appendingPathComponent("demo.gif"))
try await render(linkedin, to: out.appendingPathComponent("linkedin.mp4"), voiceAt: linkedinVoiceAt, voiceLength: 6.4, gif: nil)
