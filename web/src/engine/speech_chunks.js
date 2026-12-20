// JavaScript version of python/backend/speech_chunks.py.
// Split the spoken script into chunks: a short first one so audio starts quickly, then one big one,
// so a whole summary costs only 2 requests to the voice service (its free tier counts requests).
import { toSpeech } from "./speech_text.js";

const SENTENCE_END = /(?<=[.!?؟])\s+/;
const CLAUSE_END = /(?<=[،,])\s+/;

// Input: one sentence and a size limit. Output: parts no longer than it, cut at commas, then spaces.
function pieces(sentence, max) {
  if (sentence.length <= max) return [sentence];
  const parts = [];
  let buf = "";
  const words = sentence.includes("،") ? sentence.split(CLAUSE_END) : sentence.split(/\s+/).filter(Boolean);
  for (const word of words) {
    if (buf && buf.length + word.length + 1 > max) { parts.push(buf); buf = word; }
    else buf = `${buf} ${word}`.trim();
  }
  return buf ? [...parts, buf] : parts;
}

// Input: display-style Arabic script, size of the first chunk and of the others.
// Output: list of speakable chunks, in order.
export function plan(script, first = 400, rest = 4000) {
  const chunks = [];
  let buf = "";
  for (const sentence of script.trim().split(SENTENCE_END))
    for (const part of pieces(toSpeech(sentence), rest)) {
      if (buf && buf.length + part.length + 1 > (chunks.length ? rest : first)) { chunks.push(buf); buf = part; }
      else buf = `${buf} ${part}`.trim();
    }
  return buf ? [...chunks, buf] : chunks;
}
