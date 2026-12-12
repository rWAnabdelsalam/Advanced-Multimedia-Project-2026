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
  // OCR often loses the tiny decimal point (13.2 -> 132). We never change the number ourselves:
  // if it is impossible for a human ('max') but /10 is possible, we only SUGGEST 13.2 and ask the user.
  const suggested = !found[2].includes(".") && marker.max && value > marker.max && marker.max >= value / 10 ? value / 10 : null;
  const after = rest.slice(found.index + found[0].length);
  return { marker: key, panel: marker.panel, value, suggested, qualifier: found[1], unit: marker.unit,
    line, unit_read: readUnit(after), lab_range: readRange(after) };
}

// Input: the text after the result. Output: the lab's printed normal range [low, high]
// ("70 - 140" -> [70, 140], "< 200" -> [null, 200], "> 40" -> [40, null]), or null if none.
export function readRange(after) {
  const num = "(\\d+(?:[.,]\\d+)?)";
  const both = after.match(new RegExp(num + "\\s*[-\u2013]\\s*" + num));
  if (both) return [toFloat(both[1]), toFloat(both[2])];
  const below = after.match(new RegExp("<\\s*=?\\s*" + num));
  if (below) return [null, toFloat(below[1])];
  const above = after.match(new RegExp(">\\s*=?\\s*" + num));
  if (above) return [toFloat(above[1]), null];
  return null;
}

// Input: all OCR text. Output: the age in years from "Age: 33", or null.
export function detectAge(text) {
  const found = text.match(/\bage\s*[:-]?\s*(\d{1,3})\b/i);
  return found ? Number(found[1]) : null;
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
