// JavaScript version of python/backend/tts_cloud.py + speech_api.py: the Egyptian Arabic voice.
// Only the spoken script is sent to Google (test names, values, fixed texts), never a name or a photo.
// GEMINI_API_KEYS is a Cloudflare secret (comma-separated). A key that is out of quota is rested for an hour.
import { HttpError } from "./http.js";

const MODEL = "gemini-2.5-flash-preview-tts";
const VOICES = { female: "Kore", male: "Charon" };
const STYLE = "Read warmly in Egyptian Arabic: "; // short: every word of the prompt counts toward the quota
const spent = new Map(); // key -> when Google last refused it

// Input: raw 24 kHz 16-bit mono audio. Output: the same audio with a WAV header (so browsers can play it).
function wav(pcm) {
  const header = new DataView(new ArrayBuffer(44));
  const text = (offset, s) => [...s].forEach((c, i) => header.setUint8(offset + i, c.charCodeAt(0)));
  text(0, "RIFF"); header.setUint32(4, 36 + pcm.length, true); text(8, "WAVE"); text(12, "fmt ");
  header.setUint32(16, 16, true); header.setUint16(20, 1, true); header.setUint16(22, 1, true);
  header.setUint32(24, 24000, true); header.setUint32(28, 48000, true); header.setUint16(32, 2, true);
  header.setUint16(34, 16, true); text(36, "data"); header.setUint32(40, pcm.length, true);
  const out = new Uint8Array(44 + pcm.length);
  out.set(new Uint8Array(header.buffer), 0);
  out.set(pcm, 44);
  return out;
}

// POST /speak {text, voice} -> WAV audio of one chunk. 503 if no key works right now.
export async function speak(env, body) {
  const text = String(body.text || "");
  if (!text.trim() || text.length > 4000) throw new HttpError(413, "Send one short chunk at a time.");
  const voice = VOICES[body.voice] || VOICES.female;
  const all = String(env.GEMINI_API_KEYS || "").split(",").map((k) => k.trim()).filter(Boolean);
  const keys = all.filter((k) => Date.now() - (spent.get(k) || 0) > 3600e3);
  const request = { contents: [{ parts: [{ text: STYLE + text }] }], generationConfig: { responseModalities: ["AUDIO"],
    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } };
  for (const key of keys.length ? keys : all) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST", headers: { "x-goog-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify(request) });
    if ([401, 403, 429].includes(res.status)) { spent.set(key, Date.now()); continue; } // try the next key
    if (!res.ok) break;
    const data = await res.json();
    const b64 = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!b64) break;
    const pcm = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return new Response(wav(pcm), { headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store" } });
  }
  throw new HttpError(503, "Server voice unavailable right now.");
}
