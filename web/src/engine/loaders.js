// JavaScript version of python/backend/loaders.py.
// The same JSON files the Python code reads (python/data/) are bundled into the website.
import MARKERS from "../../../python/data/markers.json";
import PANELS from "../../../python/data/panels.json";
import EXPLAIN from "../../../python/data/explanations_ar.json";
import INFO from "../../../python/data/marker_info.json";
import NARRATION from "../../../python/data/narration_ar.json";
import LEXICON from "../../../python/data/speech_lexicon_ar.json";

export { MARKERS, PANELS, EXPLAIN, INFO, NARRATION, LEXICON };
export const TEMPLATES = EXPLAIN._templates; // shared Arabic sentences (edge, unknown, summary...)

// Python's "text {name}".format(name=...): fills {key} with values[key].
export function fmt(template, values) {
  return template.replace(/\{(\w+)\}/g, (all, key) => (key in values ? String(values[key]) : all));
}

// Python's round(x, digits) for display (21.8 stays 21.8).
export const round = (x, digits = 0) => Math.round(x * 10 ** digits) / 10 ** digits;
