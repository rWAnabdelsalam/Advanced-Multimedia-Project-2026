// JavaScript version of python/backend/explain.py (Mohamed).
// Attach the pre-written Egyptian Arabic text and the plain "what is this test?" text to each result,
// and build the summary and the three "questions to ask your doctor" (fixed templates, no text generation).
import { EXPLAIN, INFO, MARKERS, TEMPLATES, fmt } from "./loaders.js";

// Input: rated results and unknown tests. Output: none; adds names and texts in place.
export function explain(results, unknown) {
  for (const r of results) {
    const marker = MARKERS[r.marker];
    [r.name_en, r.name_ar] = [marker.en, marker.ar];
    [r.about_ar, r.about_en] = [INFO[r.marker].ar, INFO[r.marker].en];
    let text = EXPLAIN[r.marker][r.status];
    if (r.near_edge) text += " " + TEMPLATES.edge;
    if (r.check_value) text = TEMPLATES.check_value + " " + text;
    r.text_ar = text;
  }
  for (const u of unknown) u.text_ar = TEMPLATES.unknown;
}

// Input: rated results. Output: [number needing attention, Arabic summary sentence].
export function summary(results) {
  const count = results.filter((r) => r.status !== "normal").length;
  if (count === 0) return [0, TEMPLATES.summary_none];
  if (count === 1) return [1, TEMPLATES.summary_one];
  return [count, fmt(TEMPLATES.summary_some, { count })];
}

// Input: rated results. Output: exactly 3 Arabic questions (abnormal tests first, then general ones).
export function doctorQuestions(results) {
  const questions = [];
  for (const r of results)
    if (r.status !== "normal" && questions.length < 2) questions.push(fmt(TEMPLATES["question_" + r.status], { name: r.name_ar }));
  for (const general of TEMPLATES.questions_general) if (questions.length < 3) questions.push(general);
  return questions;
}
