// JavaScript version of python/backend/units.py (Mohamed).
// Read the unit printed next to a result so two reports can be compared safely.
// A unit is only used if it is one we know; OCR noise like '9/dl' is ignored, never guessed.
import { MARKERS } from "./loaders.js";

const EXTRA = ["g/l", "umol/l", "mmol/l", "mg/l", "iu/l", "miu/l", "uiu/ml", "10^9/l", "10^12/l", "mg%"];
const UNIT = /[a-zA-Zµμ%^*\d.]+(?:\/[a-zA-Zµμ]+)+|%|\bf[lL]\b|\bpg\b/;

// Input: a unit text. Output: simple lower-case form: 'x10^3/µL' and '10^3/uL' both -> '10^3/ul'.
export const normalize = (unit) => unit.toLowerCase().replace(/[µμ]/g, "u").replace(/^x|\s|\*/g, "");

export const KNOWN = new Set([...Object.values(MARKERS).map((m) => normalize(m.unit)), ...EXTRA]);

// Input: the text after the result number. Output: a known unit (normalized), or null.
export function readUnit(after) {
  const found = after.match(UNIT);
  const unit = found ? normalize(found[0]) : null;
  return unit && KNOWN.has(unit) ? unit : null;
}

// Input: two normalized units (or null). Output: false only if both were read and they differ.
export const sameUnit = (a, b) => a == null || b == null || a === b;
