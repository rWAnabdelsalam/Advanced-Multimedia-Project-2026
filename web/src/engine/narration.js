// JavaScript version of python/backend/narration.py (Mohamed).
// The spoken explanation: one Egyptian Arabic script built from the checked results.
// All wording comes from python/data/narration_ar.json.
import { NARRATION as N, fmt } from "./loaders.js";
import { gap } from "./quick.js";

const MAX_DETAILED = 4; // results explained one by one; the rest are only named

// Input: a number. Output: its text without changing it (13.0 -> '13', 4.25 -> '4.25').
export const num = (v) => String(Number(v));

// Input: a result. Output: true if the number is past a panic limit (whether or not it is confirmed).
export function pastDangerLimit(r) {
  const [lo, hi] = N.critical_limits[r.marker] || [null, null];
  return (lo !== null && r.value < lo) || (hi !== null && r.value > hi);
}

// Input: a result. Output: true if it is past a panic limit AND the user/OCR is sure of it.
export const isCritical = (r) => !r.uncertain && pastDangerLimit(r);

// Input: limits (null = none). Output: the spoken normal range.
export function rangeText(lo, hi) {
  if (lo !== null && hi !== null) return fmt(N.range_both, { lo: num(lo), hi: num(hi) });
  return hi !== null ? fmt(N.range_hi, { hi: num(hi) }) : fmt(N.range_lo, { lo: num(lo) });
}

// Input: a low/high result and its position. Output: a sentence with value, range, level, meaning.
function detail(r, i) {
  const level = N[r.status + (gap(r) < 0.1 ? "_bit" : "")];
  const first = r.text_ar.split(".")[0] + ".";
  const lead = N.transitions[Math.min(i, N.transitions.length - 1)];
  return lead + fmt(N.result, { name: r.name_ar, value: (r.qualifier || "") + num(r.value), unit: r.unit,
    range: rangeText(...r.range), level }) + " " + first;
}

// Input: results. Output: their Arabic names joined naturally ('أ، ب و ج').
function names(rs) {
  const n = rs.map((r) => r.name_ar);
  return n.length === 1 ? n[0] : n.slice(0, -1).join("، ") + " و" + n.at(-1);
}

// Input: rated results and the panels shown. Output: the spoken script (plain text).
export function narration(results, panelIds) {
  const sure = results.filter((r) => !r.uncertain);
  const unclear = results.filter((r) => r.uncertain);
  const critical = sure.filter(isCritical);
  const flagged = sure.filter((r) => r.status !== "normal" && !critical.includes(r)).sort((a, b) => gap(b) - gap(a));
  const normal = sure.filter((r) => r.status === "normal");
  let out;
  if (critical.length) out = [N.open_critical, ...critical.map((r) => fmt(N.critical, { name: r.name_ar, value: num(r.value), unit: r.unit }))];
  else if (unclear.length) out = [N.open_unclear];
  else if (!flagged.length) out = [N.open_good];
  else if (flagged.length <= Math.max(2, Math.floor(sure.length / 4))) out = [fmt(N.open_most, { n: flagged.length === 1 ? N.n_one : N.n_some })];
  else out = [N.open_several];
  const used = panelIds.filter((p) => results.some((r) => r.panel === p));
  out.push(...used.slice(0, 2).filter((p) => p in N.panels).map((p) => N.panels[p]));
  out.push(...flagged.slice(0, MAX_DETAILED).map(detail));
  const rest = flagged.slice(MAX_DETAILED);
  if (rest.length) out.push(`وكمان ${names(rest)} برا المعدل، وتفاصيلهم قدامك في الشاشة.`);
  const edge = normal.filter((r) => r.near_edge);
  const plain = normal.filter((r) => !r.near_edge).slice(0, 4);
  if (plain.length) out.push(fmt(N[plain.length > 1 ? "normal_group" : "normal_one"], { names: names(plain) }));
  if (edge.length) out.push(fmt(N.edge, { names: names(edge.slice(0, 2)) }));
  if (unclear.length) out.push(fmt(N.unclear, { names: names(unclear) }));
  const important = [...critical, ...flagged];
  out.push(important.length ? fmt(N.next, { names: names(important.slice(0, 2)) }) : N.next_good);
  out.push(N.close);
  return out.join("\n");
}
