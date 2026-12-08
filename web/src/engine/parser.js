// JavaScript version of python/backend/parser.py (Mohamed).
// Turn OCR text lines into results: test name -> number, using regular expressions.
import { MARKERS } from "./loaders.js";
import { matchMarker } from "./names.js";
import { readUnit } from "./units.js";

// A number like 13.5, 7,2 or 250,000 with an optional < or >, not glued to other characters,
// and not "1st" (as in "ESR 1st hour").
const NUMBER = /([<>]?)\s*(?<![\p{L}\p{N}_.])(\d+(?:[.,]\d+)*)(?![\d.,]*\d|st\b|nd\b|rd\b|th\b)/u;
// An unknown test: a name made of letters, then a number.
const UNKNOWN = /^([A-Za-z][A-Za-z .()/-]{2,40}?)\s*:?\s+([<>]?\d+(?:[.,]\d+)?)(?!\S)/;
const NOT_A_TEST = new Set(["age", "date", "patient", "name", "sex", "gender", "tel", "phone", "page",
  "id", "no", "year", "years", "lab", "laboratory", "dr", "street", "branch"]);

// Input: number text. Output: number. '250,000' is thousands; '7,2' is a decimal comma.
export function toFloat(text) {
  if (/^\d{1,3}(,\d{3})+$/.test(text)) return parseFloat(text.replace(/,/g, ""));
  return parseFloat(text.replace(",", "."));
}

// Input: a line with no known test. Output: {marker: null, name, value} if it looks like a test.
export function parseUnknown(line) {
  const found = line.trim().match(UNKNOWN);
  if (!found || (found[1].toLowerCase().match(/[a-z]+/g) || []).some((w) => NOT_A_TEST.has(w))) return null;
  return { marker: null, name: found[1].trim(), value: toFloat(found[2].replace(/^[<>]/, "")) };
}

// Input: one OCR line. Output: a result object, or null if the line has no test value.
export function parseLine(line) {
  const [key, rest] = matchMarker(line);
  if (key === null) return parseUnknown(line);
  const found = rest.match(NUMBER);
  if (!found) return null;
  const before = rest.slice(0, found.index);
  if ((before.match(/\(/g) || []).length > (before.match(/\)/g) || []).length) return null; // inside "(": the range
  const marker = MARKERS[key];
  let value = toFloat(found[2]);
  if (marker.count_scale && value >= 1000) value /= marker.count_scale; // 250,000/uL -> 250 x10^3/uL
  let fixed = false;
  // OCR often loses the tiny decimal point (13.2 -> 132). If the value is impossible for a
  // human ('max') but /10 is possible, put the point back and flag it.
  if (!found[2].includes(".") && marker.max && value > marker.max && marker.max >= value / 10) [value, fixed] = [value / 10, true];
  return { marker: key, panel: marker.panel, value, decimal_fixed: fixed, qualifier: found[1], unit: marker.unit,
    line, unit_read: readUnit(rest.slice(found.index + found[0].length)) };
}

// Input: all OCR text. Output: 'male', 'female' or null, read from 'Sex:' or 'Gender:'.
export function detectSex(text) {
  const found = text.toLowerCase().match(/\b(sex|gender)\s*[:-]?\s*(male|female|m|f)\b/);
  if (!found) return null;
  return found[2].startsWith("f") ? "female" : "male";
}

// Input: all OCR lines. Output: [known results, unknown tests]. Each known test is kept once.
export function parseReport(lines) {
  const known = [], unknown = [], seen = new Set();
  for (const line of lines) {
    const result = parseLine(line);
    if (!result) continue;
    if (result.marker === null) unknown.push(result);
    else if (!seen.has(result.marker)) { seen.add(result.marker); known.push(result); }
  }
  return [known, unknown];
}
