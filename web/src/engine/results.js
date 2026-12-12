// JavaScript version of python/backend/results.py (Rwan: sources and confidence; Mohamed: the rest).
// Turn parsed results into everything the screen needs. Used by the first analysis AND after
// the user confirms a value, so both always go through the same rules.
import { PANELS } from "./loaders.js";
import { applyRules } from "./rules.js";
import { explain, summary, doctorQuestions } from "./explain.js";
import { quickQuestions } from "./quick.js";
import { isCritical, narration } from "./narration.js";

const MIN_CONF = 70; // Tesseract confidence (0-100) below which a number must be confirmed by the user

// Input: results and the OCR lines. Output: none; each result gets the 'box' of its line on the photo
// and 'conf' (OCR confidence), so we can show where it was read.
export function attachSources(known, unknown, lines) {
  const where = new Map();
  for (const line of lines) if (!where.has(line.text)) where.set(line.text, line);
  for (const r of [...known, ...unknown]) {
    const line = where.get(r.line || "");
    if (line) [r.box, r.conf] = [line.box, line.conf];
  }
}

// Input: results, unknown tests, sex and the panel ids to show. Output: panels, summary, questions,
// quick questions and the spoken script. A value the OCR is unsure about stays 'uncertain'.
export function finish(known, unknown, sex, panelIds) {
  applyRules(known, sex);
  for (const r of known) {
    if (r.confirmed) r.check_value = false;
    r.uncertain = !r.confirmed && (r.check_value || (r.conf ?? 100) < MIN_CONF);
    r.critical = isCritical(r); // past a danger limit: the site shows "contact your doctor today"
  }
  explain(known, unknown);
  for (const p of new Set(known.map((r) => r.panel))) if (!panelIds.includes(p)) panelIds.push(p);
  const [count, summaryAr] = summary(known);
  const doctor = doctorQuestions(known);
  return {
    panels: panelIds.map((p) => ({ id: p, en: PANELS[p].en, ar: PANELS[p].ar, markers: known.filter((r) => r.panel === p) })),
    unknown, attention_count: count, summary_ar: summaryAr, questions_ar: doctor,
    quick_ar: quickQuestions(known, doctor), spoken_ar: narration(known, panelIds),
  };
}
