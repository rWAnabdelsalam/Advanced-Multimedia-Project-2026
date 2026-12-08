// JavaScript version of python/backend/names.py (Mohamed).
// Find which test a text line is about, using the name variations ('aliases') in markers.json.
// OCR confuses look-alike characters (0/O, 1/l/i, 8/S), so both sides are 'squashed' first.
import { MARKERS } from "./loaders.js";
import { ratio } from "./difflib.js";

const LOOK_ALIKE = { 0: "o", 1: "l", i: "l", "|": "l", 8: "s", 5: "s" };
const isAlnum = (ch) => /^[\p{L}\p{N}]$/u.test(ch);

// Input: text. Output: lower-case letters/digits only, look-alikes merged ('8.G.0.T' -> 'sgot').
export function squash(text) {
  let out = "";
  for (let ch of text.toLowerCase()) {
    ch = LOOK_ALIKE[ch] ?? ch;
    if (isAlnum(ch)) out += ch;
  }
  return out;
}

// [squashed alias, marker id], longest first so "HDL Cholesterol" wins over "HDL".
const ALIASES = Object.entries(MARKERS)
  .flatMap(([key, m]) => m.aliases.map((a) => [squash(a), key]))
  .sort((a, b) => b[0].length - a[0].length);

// Input: line and a squashed alias. Output: the rest of the line after the name, or null.
export function matchStart(line, target) {
  for (let i = 0; i < line.length; i++) {
    const built = squash(line.slice(0, i + 1));
    if (built.length >= target.length) {
      const next = line.slice(i + 1, i + 2); // must end the name: not a letter, digit or '/' (mg/dL)
      return built === target && !(next && isAlnum(next)) && next !== "/" ? line.slice(i + 1) : null;
    }
  }
  return null;
}

// Fallback for garbled names ('Hacmeglobin'): words before the first number must be 80% similar.
export function closeMatch(line) {
  const head = line.split(/[\d(]/)[0];
  const name = squash(head);
  let bestKey = null, bestScore = 0;
  for (const [alias, key] of ALIASES) {
    if (alias.length < 5) continue; // short names (K, Hb, ALT) must match exactly
    const score = Math.max(ratio(name, alias), ratio(name.slice(0, alias.length), alias));
    if (score > bestScore) [bestKey, bestScore] = [key, score];
  }
  return bestScore >= 0.8 ? [bestKey, line.slice(head.length)] : [null, null];
}

// Input: one OCR line. Output: [marker id, rest of line] or [null, null]. The name must start the line.
export function matchMarker(line) {
  const clean = line.replace(/^[^A-Za-z0-9]+/, "");
  const tries = [clean];
  const space = clean.indexOf(" ");
  if (space === 1 && clean.slice(2)) tries.push(clean.slice(2)); // one stray character: '| Hb'
  for (const text of tries)
    for (const [alias, key] of ALIASES) {
      const rest = matchStart(text, alias);
      if (rest !== null) return [key, rest];
    }
  return closeMatch(clean);
}
