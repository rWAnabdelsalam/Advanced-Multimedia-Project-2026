// Builds the plain-text summary a patient can show or send to their doctor, in English or Arabic.
// Numbers are copied exactly from the results. No diagnosis, no advice: only facts and questions.

// Input: [low, high] (null = no limit). Output: "13.5-17.5", "< 5.7" or "> 3".
const rangeText = ([lo, hi]) => (lo !== null && hi !== null ? `${lo}-${hi}` : hi !== null ? `< ${hi}` : `> ${lo}`);

// Input: the backend result, the optional comparison with an older report, and "en" / "ar".
// Output: the summary text, ready to copy or share.
export function doctorSummary(result, comparison, lang = "ar") {
  const t = (en, ar) => (lang === "ar" ? ar : en);
  const status = { low: t("low", "أقل من الطبيعي"), high: t("high", "أعلى من الطبيعي"), normal: t("normal", "طبيعي"),
    unverified: t("not verified", "غير مؤكد") };
  const line = (m) => `• ${m.name_en}${lang === "ar" ? ` (${m.name_ar})` : ""}: ${m.qualifier ?? ""}${m.value} ${m.unit} | ${t("normal", "الطبيعي")} ${rangeText(m.range)} | ${status[m.status]}`;
  const all = result.panels.flatMap((p) => p.markers);
  const out = all.filter((m) => m.status === "low" || m.status === "high");
  const edge = all.filter((m) => m.status === "normal" && m.near_edge);
  const unsure = all.filter((m) => m.uncertain);
  const parts = [`${t("My lab summary", "ملخص تحاليلي")} - Lab Fahmi (${new Date().toISOString().slice(0, 10)})`];
  if (result.sex) parts.push(`${t("Sex", "النوع")}: ${result.sex === "female" ? t("Female", "أنثى") : t("Male", "ذكر")}`);
  parts.push("", `${t("Outside the normal range", "أرقام خارج المعدل الطبيعي")} (${out.length}):`, ...(out.length ? out.map(line) : [t("• None", "• لا يوجد")]));
  if (edge.length) parts.push("", t("Normal but close to the limit:", "أرقام طبيعية لكن قريبة من الحد:"), ...edge.map(line));
  const rest = all.length - out.length - edge.length - unsure.length;
  parts.push("", t(`The other ${rest} values are within the normal range.`, `باقي الأرقام (${rest}) داخل المعدل الطبيعي.`));
  if (unsure.length) parts.push("", t("Values we could not read for sure (not rated; please check the original paper):",
    "أرقام لم تتأكد القراءة منها (يرجى مراجعتها في الورقة الأصلية):"), ...unsure.map(line));
  if (comparison) parts.push("", t("Change since an older report:", "التغيّر عن تحليل سابق:"), lang === "ar" ? comparison.explanation_ar : comparison.explanation_en);
  const questions = lang === "ar" ? result.questions_ar : result.questions_en;
  parts.push("", t("Questions I would like to ask:", "أسئلة أود سؤالها:"), ...questions.map((q, i) => `${i + 1}. ${q}`));
  parts.push("", t("Note: this is a simple explanation of the numbers, not a diagnosis. Please review with a doctor.",
    "ملحوظة: هذا شرح مبسط للأرقام وليس تشخيصاً. الرجاء المراجعة مع الطبيب."));
  return parts.join("\n");
}
