// JavaScript version of python/backend/explain.py (Mohamed).
// Attach the pre-written Egyptian Arabic text and the plain "what is this test?" text to each result,
// and build the summary and the three "questions to ask your doctor" (fixed templates, no text generation).
// The website adds English versions (texts_en.json) and never explains a number that is not verified yet.
import { EXPLAIN, INFO, MARKERS, TEMPLATES, TEMPLATES_EN, fmt, isAbnormal } from "./loaders.js";

// Input: rated results and unknown tests. Output: none; adds names and texts in place.
// note_ar / note_en: a short "please check" note when the number is not verified.
export function explain(results, unknown) {
  for (const r of results) {
    const marker = MARKERS[r.marker];
    [r.name_en, r.name_ar] = [marker.en, marker.ar];
    [r.about_ar, r.about_en] = [INFO[r.marker].ar, INFO[r.marker].en];
    r.note_ar = r.note_en = null;
    if (r.status === "unverified") {
      // no personal explanation until the user confirms the number
      const key = !r.unit_ok ? "unit_mismatch" : r.verify_urgent ? "verify_urgent" : "verify_value";
      r.note_ar = TEMPLATES[key];
      r.note_en = TEMPLATES_EN[key];
      if (r.suggested != null && r.unit_ok) {
        r.note_ar += " " + fmt(TEMPLATES.verify_suggest, { suggested: r.suggested });
        r.note_en += " " + fmt(TEMPLATES_EN.verify_suggest, { suggested: r.suggested });
      }
      r.text_ar = r.note_ar;
      continue;
    }
    let text = EXPLAIN[r.marker][r.status];
    if (r.near_edge) text += " " + TEMPLATES.edge;
    r.text_ar = text;
  }
  for (const u of unknown) [u.text_ar, u.text_en] = [TEMPLATES.unknown, TEMPLATES_EN.unknown];
}

// Input: results and a template set. Output: [number of low/high results, summary sentence].
// Values still waiting for the user's check are not counted.
export function summary(results, T = TEMPLATES) {
  const count = results.filter(isAbnormal).length;
  if (count === 0) return [0, T.summary_none];
  if (count === 1) return [1, T.summary_one];
  return [count, fmt(T.summary_some, { count })];
}

// Input: results, a template set and "ar"/"en". Output: exactly 3 questions (abnormal tests first,
// then general ones). Unverified values never create a question.
export function doctorQuestions(results, T = TEMPLATES, lang = "ar") {
  const questions = [];
  for (const r of results)
    if (isAbnormal(r) && questions.length < 2) questions.push(fmt(T["question_" + r.status], { name: lang === "ar" ? r.name_ar : r.name_en }));
  for (const general of T.questions_general) if (questions.length < 3) questions.push(general);
  return questions;
}
