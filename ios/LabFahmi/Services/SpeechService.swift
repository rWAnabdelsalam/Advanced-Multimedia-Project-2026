import AVFoundation
import Foundation
import Observation

/// Reads the Egyptian Arabic summary aloud with the same Google Gemini voice as the website.
///
/// The app sends only the spoken script (test names and values, no photo, no name) to the Lab Fahmi
/// server (`/api/speak`), which holds the Gemini key; the key is never in the app. Chunk 1 plays while
/// the rest is generated. If the server can't be reached (offline, out of quota), it falls back to the
/// Arabic voice installed on the iPhone, like the website's fallback.
@Observable
final class SpeechService: NSObject, AVSpeechSynthesizerDelegate, AVAudioPlayerDelegate {
    enum Voice: String, CaseIterable { case female, male }

    /// The Lab Fahmi website's speech endpoint (`web/server/speech.js`).
    static let endpoint = URL(string: "https://labfahmi.pages.dev/api/speak")

    private(set) var isSpeaking = false
    /// True while the first chunk is being generated ("Preparing audio...").
    private(set) var isPreparing = false
    var voice: Voice = .female

    private let synthesizer = AVSpeechSynthesizer()
    private var player: AVAudioPlayer?
    private var playback: Task<Void, Never>?
    private var finishedChunk: CheckedContinuation<Void, Never>?
    /// voice + chunk -> WAV, kept in memory only, so pressing play again is instant.
    private var cache: [String: Data] = [:]

    override init() {
        super.init()
        synthesizer.delegate = self
    }

    /// - Parameter script: the display-style Arabic script (`LabReport.spokenAR` without markdown symbols).
    func speak(_ script: String, lexicon: [String: Any]) {
        stop()
        // Play even when the ring/silent switch is on, like a podcast app.
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
        try? AVAudioSession.sharedInstance().setActive(true)
        isSpeaking = true
        isPreparing = true
        let chunks = SpeechText.plan(script, lexicon: lexicon)
        let voice = voice
        playback = Task {
            // Ask for every chunk at once (only 2-4), so later parts are ready before they are needed.
            let downloads = chunks.map { chunk in Task { try await self.audio(for: chunk, voice: voice) } }
            for (index, download) in downloads.enumerated() {
                guard let data = try? await download.value, !Task.isCancelled,
                      let player = try? AVAudioPlayer(data: data) else {
                    if index == 0, !Task.isCancelled {  // server voice unavailable: use the iPhone's voice
                        isPreparing = false
                        speakOnDevice(SpeechText.toSpeech(script, lexicon: lexicon))
                    } else {
                        finish()
                    }
                    downloads.forEach { $0.cancel() }
                    return
                }
                isPreparing = false
                self.player = player
                player.delegate = self
                await withCheckedContinuation { continuation in
                    finishedChunk = continuation
                    player.play()
                }
                if Task.isCancelled { return }
            }
            finish()
        }
    }

    func stop() {
        playback?.cancel()
        playback = nil
        player?.stop()
        player = nil
        resumeChunk()
        if synthesizer.isSpeaking { synthesizer.stopSpeaking(at: .immediate) }
        isSpeaking = false
        isPreparing = false
    }

    /// One chunk's WAV audio, from memory or from the server.
    private func audio(for chunk: String, voice: Voice) async throws -> Data {
        let key = voice.rawValue + chunk
        if let cached = cache[key] { return cached }
        guard let endpoint = Self.endpoint else { throw URLError(.badURL) }
        var request = URLRequest(url: endpoint, timeoutInterval: 30)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: ["text": chunk, "voice": voice.rawValue])
        let (data, response) = try await URLSession.shared.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
        cache[key] = data
        return data
    }

    private func speakOnDevice(_ text: String) {
        let utterance = AVSpeechUtterance(string: text)
        let voices = AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix("ar") }
            .sorted { $0.quality.rawValue > $1.quality.rawValue }
        let wanted: AVSpeechSynthesisVoiceGender = voice == .female ? .female : .male
        utterance.voice = voices.first { $0.gender == wanted } ?? voices.first ?? AVSpeechSynthesisVoice(language: "ar-SA")
        utterance.rate = AVSpeechUtteranceDefaultSpeechRate * 0.95
        synthesizer.speak(utterance)
    }

    private func finish() {
        isSpeaking = false
        isPreparing = false
    }

    private func resumeChunk() {
        finishedChunk?.resume()
        finishedChunk = nil
    }

    nonisolated func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
        Task { @MainActor in self.resumeChunk() }
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        Task { @MainActor in self.finish() }
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
        Task { @MainActor in self.finish() }
    }
}
