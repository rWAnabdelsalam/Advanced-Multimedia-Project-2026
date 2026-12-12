// JavaScript version of python/backend/compare.py (Mohamed).
// Compare two reports test by test: same test, same unit only, and never 'better' or 'worse'.
// The website writes the explanation in Arabic and English.
import { TEMPLATES, TEMPLATES_EN, fmt, round } from "./loaders.js";
import { sameUnit } from "./units.js";

const MEANINGFUL = 10; // a change of 10% or more is worth mentioning
const LABEL = {
  ar: { low: "أقل من الطبيعي", normal: "طبيعي", high: "أعلى من الطبيعي" },
  en: { low: "below normal", normal: "normal", high: "above normal" },
};

// Input: the same test from the older and newer report. Output: one row ('skip' = why not compared).
export function row(prev, cur) {
  const base = { marker: cur.marker, name_ar: cur.name_ar, name_en: cur.name_en, unit: cur.unit, prev: prev.value,
    cur: cur.value, range: cur.range, prev_status: prev.status, cur_status: cur.status, skip: null };
  const skip = !sameUnit(prev.unit_read, cur.unit_read) ? "cmp_unit" : prev.uncertain || cur.uncertain ? "cmp_check" : null;
  if (skip) [base.skip, base.skip_en] = [TEMPLATES[skip], TEMPLATES_EN[skip]];
  else {
    base.diff = round(cur.value - prev.value, 2);
    base.pct = prev.value ? round((100 * base.diff) / prev.value, 1) : null;
    base.meaningful = (base.pct === null && base.diff !== 0) || Math.abs(base.pct || 0) >= MEANINGFUL || prev.status !== cur.status;
  }
  return base;
}

// Input: a meaningful row and "ar"/"en". Output: one neutral sentence (numbers, direction, status).
export function sentence(r, lang = "ar") {
  const T = lang === "ar" ? TEMPLATES : TEMPLATES_EN;
  let text = fmt(T.cmp_line, { name: lang === "ar" ? r.name_ar : r.name_en, prev: r.prev, cur: r.cur, unit: r.unit,
    dir: r.diff > 0 ? T.cmp_up : T.cmp_down, diff: Math.abs(r.diff), pct: r.pct !== null ? Math.abs(r.pct) : "-" });
  if (r.prev_status !== r.cur_status)
    text += fmt(T.cmp_status, { prev_label: LABEL[lang][r.prev_status], cur_label: LABEL[lang][r.cur_status] });
  return text;
}

// Input: rows and "ar"/"en". Output: the whole explanation in that language.
function explanation(rows, lang) {
  const T = lang === "ar" ? TEMPLATES : TEMPLATES_EN;
  const changed = rows.filter((r) => r.meaningful);
  if (!rows.length) return T.cmp_nothing;
  if (!changed.length) return T.cmp_none + " " + T.cmp_end;
  return [fmt(T.cmp_head, { n: changed.length }), ...changed.slice(0, 6).map((r) => sentence(r, lang)), T.cmp_end].join("\n");
}

// Input: result lists of the older and newer report. Output: {rows, explanation_ar, explanation_en}.
export function compare(previous, current) {
  const old = Object.fromEntries(previous.map((r) => [r.marker, r]));
  const rows = current.filter((r) => r.marker in old).map((r) => row(old[r.marker], r));
  return { rows: [...rows].sort((a, b) => Number(!a.meaningful) - Number(!b.meaningful)),
    explanation_ar: explanation(rows, "ar"), explanation_en: explanation(rows, "en") };
}
