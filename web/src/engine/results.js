// JavaScript version of python/backend/results.py (Rwan: sources and confidence; Mohamed: the rest).
// Turn parsed results into everything the screen needs. Used by the first analysis AND after
// the user confirms a value, so both always go through the same rules.
import { PANELS, TEMPLATES_EN, isAbnormal } from "./loaders.js";
import { applyRules } from "./rules.js";
import { explain, summary, doctorQuestions } from "./explain.js";
import { quickQuestions } from "./quick.js";
import { isCritical, narration, pastDangerLimit } from "./narration.js";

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
    if (r.confirmed) [r.check_value, r.suggested] = [false, null];
    // Not sure we read it right (low OCR confidence, a far-out number, a possibly lost decimal point)
    // or printed in a unit our ranges don't use: we don't rate it until the user checks it.
    r.uncertain = !r.unit_ok || (!r.confirmed && (r.check_value || (r.conf ?? 100) < MIN_CONF));
    r.verify_urgent = r.uncertain && r.unit_ok && pastDangerLimit(r); // "check this now" in red
    if (r.uncertain) [r.status, r.near_edge] = ["unverified", false];
    r.critical = isCritical(r); // past a danger limit and verified: the site shows "contact your doctor today"
  }
  explain(known, unknown);
  for (const p of new Set(known.map((r) => r.panel))) if (!panelIds.includes(p)) panelIds.push(p);
  const [count, summaryAr] = summary(known);
  const doctor = doctorQuestions(known);
  const doctorEn = doctorQuestions(known, TEMPLATES_EN, "en");
  return {
    panels: panelIds.map((p) => ({ id: p, en: PANELS[p].en, ar: PANELS[p].ar, markers: known.filter((r) => r.panel === p) })),
    unknown, attention_count: count, summary_ar: summaryAr, summary_en: summary(known, TEMPLATES_EN)[1],
    // detected / verified (sure or confirmed) / still waiting for the user's check
    verification: { detected: known.length, verified: known.filter((r) => !r.uncertain).length,
      to_check: known.filter((r) => r.uncertain).length, abnormal: known.filter(isAbnormal).length },
    questions_ar: doctor, questions_en: doctorEn,
    quick_ar: quickQuestions(known, doctor), quick_en: quickQuestions(known, doctorEn, TEMPLATES_EN, "en"),
    spoken_ar: narration(known, panelIds),
  };
}
