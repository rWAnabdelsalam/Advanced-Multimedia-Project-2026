// JavaScript version of python/backend/compare.py (Mohamed).
// Compare two reports test by test: same test, same unit only, and never 'better' or 'worse'.
import { TEMPLATES as T, fmt, round } from "./loaders.js";
import { sameUnit } from "./units.js";

const MEANINGFUL = 10; // a change of 10% or more is worth mentioning
const LABEL = { low: "أقل من الطبيعي", normal: "طبيعي", high: "أعلى من الطبيعي" };

// Input: the same test from the older and newer report. Output: one row ('skip' says why not compared).
export function row(prev, cur) {
  const base = { marker: cur.marker, name_ar: cur.name_ar, name_en: cur.name_en, unit: cur.unit, prev: prev.value,
    cur: cur.value, range: cur.range, prev_status: prev.status, cur_status: cur.status, skip: null };
  if (!sameUnit(prev.unit_read, cur.unit_read)) base.skip = T.cmp_unit;
  else if (prev.uncertain || cur.uncertain) base.skip = T.cmp_check;
  else {
    base.diff = round(cur.value - prev.value, 2);
    base.pct = prev.value ? round((100 * base.diff) / prev.value, 1) : null;
    base.meaningful = (base.pct === null && base.diff !== 0) || Math.abs(base.pct || 0) >= MEANINGFUL || prev.status !== cur.status;
  }
  return base;
}

// Input: a meaningful row. Output: one neutral Arabic sentence (numbers, direction, status).
export function sentence(r) {
  let text = fmt(T.cmp_line, { name: r.name_ar, prev: r.prev, cur: r.cur, unit: r.unit,
    dir: r.diff > 0 ? T.cmp_up : T.cmp_down, diff: Math.abs(r.diff), pct: r.pct !== null ? Math.abs(r.pct) : "-" });
  if (r.prev_status !== r.cur_status) text += fmt(T.cmp_status, { prev_label: LABEL[r.prev_status], cur_label: LABEL[r.cur_status] });
  return text;
}

// Input: result lists of the older and newer report. Output: {rows, explanation_ar}.
export function compare(previous, current) {
  const old = Object.fromEntries(previous.map((r) => [r.marker, r]));
  const rows = current.filter((r) => r.marker in old).map((r) => row(old[r.marker], r));
  const changed = rows.filter((r) => r.meaningful);
  let text;
  if (!rows.length) text = T.cmp_nothing;
  else if (!changed.length) text = T.cmp_none + " " + T.cmp_end;
  else text = [fmt(T.cmp_head, { n: changed.length }), ...changed.slice(0, 6).map(sentence), T.cmp_end].join("\n");
  return { rows: [...rows].sort((a, b) => Number(!a.meaningful) - Number(!b.meaningful)), explanation_ar: text };
}
