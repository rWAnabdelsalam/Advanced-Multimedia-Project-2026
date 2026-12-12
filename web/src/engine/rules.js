// JavaScript version of python/backend/rules.py (Mohamed).
// Compare each value with its normal range and label it low, normal or high (plain if/else rules).
import { MARKERS } from "./loaders.js";
import { normalize } from "./units.js";

const EDGE = 0.05; // a normal value within 5% of a limit is "near the edge"
const FAR = 5; // a value 5x beyond a limit is probably an OCR slip (4.6 read as 46): ask to check
const LAB_RANGE_TRUST = 2; // a printed lab range is used only if each limit is within 2x of our default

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

// Input: the range printed by the lab (or null) and our default range.
// Output: the lab's range if we trust it, else null. OCR can lose decimal points in ranges too
// ("135-175" for 13.5-17.5), so a lab limit far from the published one is ignored.
export function trustedLabRange(lab, def) {
  if (!lab) return null;
  const [lo, hi] = lab;
  if (lo !== null && hi !== null && lo >= hi) return null;
  let shared = 0;
  for (const i of [0, 1]) {
    if (lab[i] === null || def[i] === null) continue;
    if (lab[i] === 0 && def[i] === 0) { shared++; continue; }
    const ratio = lab[i] / def[i];
    if (!(ratio >= 1 / LAB_RANGE_TRUST && ratio <= LAB_RANGE_TRUST)) return null;
    shared++;
  }
  return shared ? lab : null;
}

// Input: parsed results and sex. Output: same results with range (and where it came from), status,
// near_edge, check_value and unit_ok.
export function applyRules(results, sex) {
  for (const r of results) {
    const marker = MARKERS[r.marker];
    const def = getRange(marker, sex);
    const lab = trustedLabRange(r.lab_range, def);
    r.range = lab || def;
    // "lab": printed on the report; "default": our adult range for this sex; "default_both": sex unknown,
    // so the widest of the male and female ranges is used.
    r.range_source = lab ? "lab" : "any" in marker.range || sex ? "default" : "default_both";
    r.unit_ok = !r.unit_read || r.unit_read === normalize(marker.unit);
    [r.status, r.near_edge] = classify(r.value, r.range[0], r.range[1]);
    r.check_value = looksMisread(r.value, r.range[0], r.range[1]) || r.suggested != null;
  }
  return results;
}
