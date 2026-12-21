// Writes an original, calm background track (soft pad + gentle bell arpeggio, 84 BPM, C major) as a WAV.
// Made from scratch so the videos carry no licensed music.
// Usage: swift make_music.swift <out.wav> <seconds>
import Foundation

let args = CommandLine.arguments
let seconds = Double(args[2]) ?? 60
let rate = 44100.0
let count = Int(seconds * rate)
let beat = 60.0 / 84.0
let bar = beat * 4
// I - V - vi - IV in C major, as MIDI notes.
let chords: [[Double]] = [[48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69], [41, 57, 60, 65]]
func hz(_ midi: Double) -> Double { 440 * pow(2, (midi - 69) / 12) }

var left = [Float](repeating: 0, count: count)
var right = [Float](repeating: 0, count: count)

// Pad: detuned sines per chord note, slow swell inside each bar.
for i in 0..<count {
    let t = Double(i) / rate
    let chord = chords[Int(t / bar) % chords.count]
    let inBar = t.truncatingRemainder(dividingBy: bar)
    let swell = min(1, inBar / 0.8) * (0.75 + 0.25 * cos(.pi * inBar / bar))
    var l = 0.0, r = 0.0
    for (n, note) in chord.enumerated() {
        let f = hz(note)
        let v = sin(2 * .pi * f * t) + 0.5 * sin(2 * .pi * f * 1.003 * t) + 0.15 * sin(4 * .pi * f * t)
        let pan = n % 2 == 0 ? 0.6 : 0.4
        l += v * pan; r += v * (1 - pan)
    }
    left[i] = Float(l * swell * 0.035)
    right[i] = Float(r * swell * 0.035)
}

// Bell arpeggio: eighth notes walking up the chord an octave higher, soft attack, exponential decay.
let step = beat / 2
var k = 0
while Double(k) * step < seconds {
    let start = Double(k) * step
    let chord = chords[Int(start / bar) % chords.count]
    let pattern = [1, 2, 3, 2, 1, 3, 2, 3]
    let f = hz(chord[pattern[k % pattern.count]] + 12)
    let accent = k % 4 == 0 ? 1.0 : 0.7
    let pan = 0.5 + 0.25 * sin(Double(k) * 0.9)
    let first = Int(start * rate), length = Int(2.2 * rate)
    for j in 0..<length where first + j < count {
        let t = Double(j) / rate
        let env = min(1, t / 0.008) * exp(-t * 2.6)
        let v = (sin(2 * .pi * f * t) + 0.3 * sin(2 * .pi * f * 2.01 * t) * exp(-t * 4)) * env * accent * 0.06
        left[first + j] += Float(v * (1 - pan) * 2)
        right[first + j] += Float(v * pan * 2)
    }
    k += 1
}

// Simple echo for space, then fade in/out and normalise to -3 dBFS.
let delay = Int(beat * 0.75 * rate)
for i in delay..<count { left[i] += right[i - delay] * 0.25; right[i] += left[i - delay] * 0.25 }
let peak = max(left.map(abs).max() ?? 1, right.map(abs).max() ?? 1)
let gain = Double(0.708 / peak)
for i in 0..<count {
    let t = Double(i) / rate
    let fade = min(1, t / 1.5, (seconds - t) / 2.5)
    left[i] *= Float(gain * max(0, fade)); right[i] *= Float(gain * max(0, fade))
}

// 16-bit stereo WAV.
var data = Data()
func u32(_ v: UInt32) { withUnsafeBytes(of: v.littleEndian) { data.append(contentsOf: $0) } }
func u16(_ v: UInt16) { withUnsafeBytes(of: v.littleEndian) { data.append(contentsOf: $0) } }
data.append(contentsOf: Array("RIFF".utf8)); u32(UInt32(36 + count * 4)); data.append(contentsOf: Array("WAVEfmt ".utf8))
u32(16); u16(1); u16(2); u32(44100); u32(44100 * 4); u16(4); u16(16)
data.append(contentsOf: Array("data".utf8)); u32(UInt32(count * 4))
for i in 0..<count {
    u16(UInt16(bitPattern: Int16(max(-1, min(1, left[i])) * 32767)))
    u16(UInt16(bitPattern: Int16(max(-1, min(1, right[i])) * 32767)))
}
try data.write(to: URL(fileURLWithPath: args[1]))
