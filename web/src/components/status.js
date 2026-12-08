// One place that decides how a marker's status looks: colour name and label (English or Arabic).

// Input: a marker result from the backend and t(en, ar) from useLang. Output: { tone, label }.
// tone is a Tailwind colour token: "abnormal", "edge" or "normal".
export function statusOf(marker, t = (en, ar) => ar) {
  if (marker.status === "low") return { tone: "abnormal", label: t("Lower than normal", "أقل من الطبيعي") };
  if (marker.status === "high") return { tone: "abnormal", label: t("Higher than normal", "أعلى من الطبيعي") };
  if (marker.near_edge) return { tone: "edge", label: t("Normal, but close to the limit", "طبيعي بس قريب من الحد") };
  return { tone: "normal", label: t("Normal", "طبيعي") };
}

// Full class names written out, because Tailwind only keeps classes it can see in the code.
export const TONE = {
  abnormal: { text: "text-abnormal", bg: "bg-abnormal", soft: "bg-abnormal/10", border: "border-abnormal/30" },
  edge: { text: "text-edge", bg: "bg-edge", soft: "bg-edge/10", border: "border-edge/30" },
  normal: { text: "text-normal", bg: "bg-normal", soft: "bg-normal/10", border: "border-line" },
};

// Input: a number. Output: text without useless decimals (13.0 -> "13", 4.25 -> "4.25").
export function formatNumber(n) {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

// Input: [low, high] (null = no limit). Output: "13.5 – 17.5", "< 200" or "> 40".
export const rangeText = ([lo, hi]) => (lo !== null && hi !== null ? `${formatNumber(lo)} – ${formatNumber(hi)}`
  : hi !== null ? `< ${formatNumber(hi)}` : `> ${formatNumber(lo)}`);

// Input: a marker and t. Output: one plain sentence saying where the value sits, in the chosen language.
export function verdict(m, t) {
  const r = `${rangeText(m.range)} ${m.unit}`;
  if (m.status === "low") return t(`Your result is below the normal range (${r}).`, `نتيجتك أقل من المعدل الطبيعي (${r}).`);
  if (m.status === "high") return t(`Your result is above the normal range (${r}).`, `نتيجتك أعلى من المعدل الطبيعي (${r}).`);
  return t(`Your result is inside the normal range (${r}).`, `نتيجتك جوه المعدل الطبيعي (${r}).`);
}
