// JavaScript version of python/backend/quick.py (Mohamed).
// Up to three one-click questions about THIS report, each with a ready Egyptian Arabic answer.
import { TEMPLATES, fmt, isAbnormal, round } from "./loaders.js";

// Input: a low/high result. Output: how far it is beyond the limit, as a fraction of that limit.
export function gap(r) {
  const limit = r.status === "low" ? r.range[0] : r.range[1];
  return limit ? Math.abs(r.value - limit) / Math.abs(limit) : 0;
}

// Input: a low/high result and a template set. Output: a sentence with the exact distance from the limit.
export function gapAnswer(r, T = TEMPLATES) {
  const low = r.status === "low";
  const limit = low ? r.range[0] : r.range[1];
  return fmt(T[low ? "quick_gap_low" : "quick_gap_high"], {
    value: round(r.value, 2), unit: r.unit, limit, diff: round(Math.abs(r.value - limit), 2), pct: Math.round(100 * gap(r)),
  });
}

const limitText = ([lo, hi]) => (lo !== null && hi !== null ? `${lo}–${hi}` : hi !== null ? `< ${hi}` : `> ${lo}`);

// Input: a rated result and "ar"/"en". Output: what the result means, in that language.
function meaning(r, lang) {
  if (lang === "ar") return r.text_ar;
  const where = r.status === "low" ? "below" : r.status === "high" ? "above" : "inside";
  return `${r.about_en} Your result is ${where} the normal range (${limitText(r.range)} ${r.unit}).`;
}

// Input: rated results, the 3 doctor questions, a template set and "ar"/"en". Output: up to 3 {q, a}.
// Only verified low/high values are used; numbers waiting for the user's check are left out.
export function quickQuestions(results, doctor, T = TEMPLATES, lang = "ar") {
  const name = (r) => (lang === "ar" ? r.name_ar : r.name_en);
  const flagged = results.filter(isAbnormal).sort((a, b) => gap(b) - gap(a));
  const edge = results.filter((r) => r.status === "normal" && r.near_edge);
  const out = [];
  if (flagged.length) {
    const top = flagged[0];
    out.push({ q: fmt(T["quick_meaning_" + top.status], { name: name(top) }), a: meaning(top, lang) });
    out.push({ q: fmt(T.quick_gap_q, { name: name(top) }), a: gapAnswer(top, T) });
  } else {
    const names = edge.map(name).join(lang === "ar" ? "، " : ", ");
    out.push({ q: T.quick_all_q, a: T.quick_all_a + (edge.length ? fmt(T.quick_all_near, { names }) : "") });
    if (edge.length) out.push({ q: fmt(T.quick_edge_q, { name: name(edge[0]) }), a: meaning(edge[0], lang) });
  }
  out.push({ q: T.quick_doctor_q, a: doctor.map((q) => `• ${q}`).join("\n") });
  return out.slice(0, 3);
}
