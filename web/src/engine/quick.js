// JavaScript version of python/backend/quick.py (Mohamed).
// Up to three one-click questions about THIS report, each with a ready Egyptian Arabic answer.
import { TEMPLATES as T, fmt, round } from "./loaders.js";

// Input: a low/high result. Output: how far it is beyond the limit, as a fraction of that limit.
export function gap(r) {
  const limit = r.status === "low" ? r.range[0] : r.range[1];
  return limit ? Math.abs(r.value - limit) / Math.abs(limit) : 0;
}

// Input: a low/high result. Output: Arabic sentence with the exact distance from the limit.
export function gapAnswer(r) {
  const low = r.status === "low";
  const limit = low ? r.range[0] : r.range[1];
  return fmt(T[low ? "quick_gap_low" : "quick_gap_high"], {
    value: round(r.value, 2), unit: r.unit, limit, diff: round(Math.abs(r.value - limit), 2), pct: Math.round(100 * gap(r)),
  });
}

// Input: rated results and the 3 doctor questions. Output: up to 3 {q, a}.
export function quickQuestions(results, doctor) {
  const flagged = results.filter((r) => r.status !== "normal").sort((a, b) => gap(b) - gap(a));
  const edge = results.filter((r) => r.status === "normal" && r.near_edge);
  const out = [];
  if (flagged.length) {
    const top = flagged[0];
    out.push({ q: fmt(T["quick_meaning_" + top.status], { name: top.name_ar }), a: top.text_ar });
    out.push({ q: fmt(T.quick_gap_q, { name: top.name_ar }), a: gapAnswer(top) });
  } else {
    const names = edge.map((r) => r.name_ar).join("، ");
    out.push({ q: T.quick_all_q, a: T.quick_all_a + (edge.length ? fmt(T.quick_all_near, { names }) : "") });
    if (edge.length) out.push({ q: fmt(T.quick_edge_q, { name: edge[0].name_ar }), a: edge[0].text_ar });
  }
  out.push({ q: T.quick_doctor_q, a: doctor.map((q) => `• ${q}`).join("\n") });
  return out.slice(0, 3);
}
