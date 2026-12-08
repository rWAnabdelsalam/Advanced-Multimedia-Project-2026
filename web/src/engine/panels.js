// JavaScript version of python/backend/panels.py (Mohamed).
// Detect which test panels (CBC, liver, thyroid...) are in a report, using keywords from panels.json.
import { PANELS } from "./loaders.js";

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Input: lower-case text and a keyword. Output: true if it appears as a whole word ('esr' not in 'pressure').
export const hasWord = (text, keyword) => new RegExp(`(?<![a-z0-9])${escape(keyword)}(?![a-z0-9])`).test(text);

// Input: all OCR text. Output: list of panel ids found, e.g. ['cbc', 'liver'].
export function detectPanels(text) {
  const low = text.toLowerCase();
  return Object.entries(PANELS).filter(([, p]) => p.keywords.some((kw) => hasWord(low, kw))).map(([id]) => id);
}
