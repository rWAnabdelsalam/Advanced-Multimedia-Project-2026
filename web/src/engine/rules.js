// JavaScript version of python/backend/rules.py (Mohamed).
// Compare each value with its normal range and label it low, normal or high (plain if/else rules).
import { MARKERS } from "./loaders.js";

const EDGE = 0.05; // a normal value within 5% of a limit is "near the edge"
const FAR = 5; // a value 5x beyond a limit is probably an OCR slip (4.6 read as 46): ask to check

// Input: marker entry and sex. Output: [low, high] (null = no limit). Unknown sex -> the widest range.
export function getRange(marker, sex) {
  const ranges = marker.range;
  if ("any" in ranges) return [...ranges.any];
  if (sex in ranges) return [...ranges[sex]];
  const lows = Object.values(ranges).map((r) => r[0]).filter((v) => v !== null);
  const highs = Object.values(ranges).map((r) => r[1]).filter((v) => v !== null);
  return [lows.length ? Math.min(...lows) : null, highs.length ? Math.max(...highs) : null];
}

// Input: value and limits. Output: [status, nearEdge].
export function classify(value, low, high) {
  if (low !== null && value < low) return ["low", false];
  if (high !== null && value > high) return ["high", false];
  const near = [low, high].some((limit) => limit !== null && Math.abs(value - limit) <= EDGE * Math.abs(limit));
  return ["normal", near];
}

// Input: value and limits. Output: true if the value is so far out that OCR probably misread it.
export const looksMisread = (value, low, high) => (high !== null && value > FAR * high) || (low !== null && value < low / FAR);

// Input: parsed results and sex. Output: same results with range, status, near_edge, check_value.
export function applyRules(results, sex) {
  for (const r of results) {
    const [low, high] = getRange(MARKERS[r.marker], sex);
    r.range = [low, high];
    [r.status, r.near_edge] = classify(r.value, low, high);
    r.check_value = looksMisread(r.value, low, high) || Boolean(r.decimal_fixed);
  }
  return results;
}
