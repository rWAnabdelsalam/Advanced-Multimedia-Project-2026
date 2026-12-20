// Screen 3: summary, one tab per panel, unknown tests, doctor questions, disclaimer. English or Arabic.
import { useState } from "react";
import { AlertTriangle, ArrowLeft, Download, FileText, GitCompare, HelpCircle, MessageCircleQuestion } from "lucide-react";
import { exportPdf } from "../exportPdf.js";
import { recheck } from "../api.js";
import { useLang } from "../i18n.js";
import CompareSection from "../components/CompareSection.jsx";
import DoctorSummary from "../components/DoctorSummary.jsx";
import QuickQuestions from "../components/QuickQuestions.jsx";
import SaveBar from "../components/SaveBar.jsx";
import PanelTabs from "../components/PanelTabs.jsx";
import SpeakButton from "../components/SpeakButton.jsx";
import Disclaimer from "../components/Disclaimer.jsx";
import { formatNumber } from "../components/status.js";
import { speechScript } from "../speechScript.js";

const OPTION = "inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm font-medium text-ink hover:border-primary";

// Input: backend result, onUpdate(result) when a value is confirmed, onBack() to the processing steps,
// onNew() for a new report, onSignIn() to open the sign-in screen.
export default function Results({ result, onUpdate, onBack, onNew, onSignIn }) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState(null); // optional tools: null | "compare" | "doctor"
  const [comparison, setComparison] = useState(null);
  const markers = result.panels.flatMap((p) => p.markers);

  // The user confirmed one uncertain number: re-run the same rules with it, never guess it ourselves.
  async function confirm(marker, value) {
    const panels = result.panels.map((p) => ({
      ...p, markers: p.markers.map((m) => (m.marker === marker.marker ? { ...m, value, confirmed: true } : m)),
    }));
    onUpdate({ ...result, ...(await recheck({ ...result, panels })) });
  }

  const urgent = markers.filter((m) => m.critical); // past a danger limit (narration_ar.json -> critical_limits)
  const checkNow = markers.filter((m) => m.verify_urgent); // would be urgent, but the number is not verified yet
  const v = result.verification;
  const total = markers.length;
  const groups = result.panels.length;
  const tone = result.attention_count > 0 ? "text-abnormal" : "text-normal";

  return (
    <section className="space-y-6">
      {urgent.length > 0 && (
        <div role="alert" className="rounded-2xl border-2 border-abnormal bg-abnormal/10 p-5">
          <h2 className="flex items-center gap-2 text-xl font-semibold text-abnormal">
            <AlertTriangle size={22} aria-hidden /> {t("Please contact your doctor today", "كلّم دكتورك النهارده")}
          </h2>
          <p className="mt-2 text-ink">
            {t("These results are far outside the normal range. This does not mean something is wrong for sure, but a doctor should see them soon:",
              "النتايج دي بعيدة جدًا عن الطبيعي. ده مش معناه إن فيه مشكلة أكيد، بس لازم دكتور يشوفها قريب:")}
          </p>
          <ul className="mt-2 list-disc ps-6 font-semibold text-ink">
            {urgent.map((m) => (
              <li key={m.marker}>{lang === "ar" ? m.name_ar : m.name_en}: {formatNumber(m.value)} {m.unit}</li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted">
            {t("If you feel very unwell, go to the nearest emergency department.", "لو حاسس إنك تعبان جدًا، روح أقرب طوارئ.")}
          </p>
        </div>
      )}
      {checkNow.length > 0 && (
        <div role="alert" className="rounded-2xl border-2 border-dashed border-abnormal bg-surface p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-abnormal">
            <AlertTriangle size={20} aria-hidden /> {t("Please check these numbers now", "اتأكد من الأرقام دي دلوقتي")}
          </h2>
          <p className="mt-2 text-ink">
            {t("We may have misread them. If the paper really shows these numbers, they are far outside the normal range and you should contact your doctor today:",
              "ممكن نكون قريناها غلط. لو الورقة فعلًا فيها الأرقام دي، يبقوا بعاد جدًا عن الطبيعي ولازم تكلّم دكتورك النهارده:")}
          </p>
          <ul className="mt-2 list-disc ps-6 font-semibold text-ink">
            {checkNow.map((m) => <li key={m.marker}>{lang === "ar" ? m.name_ar : m.name_en}: {formatNumber(m.value)} {m.unit}</li>)}
          </ul>
          <p className="mt-2 text-sm text-muted">
            {t("If you feel very unwell, go to the nearest emergency department.", "لو حاسس إنك تعبان جدًا، روح أقرب طوارئ.")}
          </p>
        </div>
      )}
      <div className="rounded-2xl border border-line bg-surface p-5">
        <p className="text-sm text-muted">
          {t(`${total} values found in ${groups} test ${groups === 1 ? "group" : "groups"}`,
            `لقينا ${total} رقم في ${groups} ${groups === 1 ? "مجموعة" : "مجموعات"} تحاليل`)}
        </p>
        {v && (
          <div className="mt-2 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-primary/10 px-3 py-1 text-primary">{t(`${v.verified} read clearly`, `${v.verified} اتقروا بوضوح`)}</span>
            {v.to_check > 0 && (
              <span className="rounded-full border border-dashed border-ink/40 px-3 py-1 text-ink">
                {t(`${v.to_check} need your check (not counted yet)`, `${v.to_check} محتاجين تتأكد منهم (لسه مش محسوبين)`)}
              </span>
            )}
          </div>
        )}
        <h1 className={`mt-2 text-2xl font-semibold ${tone}`}>{lang === "ar" ? result.summary_ar : result.summary_en}</h1>
        <p className="mt-1 text-sm text-muted">
          {t("Tap a group below, then read each card: it says if your number is normal and what the test measures.",
            "اختار مجموعة من تحت، وفي كل كارت هتلاقي رقمك طبيعي ولا لأ، والتحليل ده بيقيس إيه.")}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <SpeakButton text={speechScript(result)} />
          <button className={OPTION} onClick={() => setOpen(open === "doctor" ? null : "doctor")}><FileText size={16} aria-hidden /> {t("Summary for my doctor", "ملخص للدكتور")}</button>
          <button className={OPTION} onClick={() => setOpen(open === "compare" ? null : "compare")}><GitCompare size={16} aria-hidden /> {t("Compare with an older report", "قارن بتحليل قديم")}</button>
          <button className={OPTION} onClick={() => exportPdf(result)}><Download size={16} aria-hidden /> {t("Download PDF", "حمّل PDF")}</button>
        </div>
        <QuickQuestions items={lang === "ar" ? result.quick_ar : result.quick_en} />
        <SaveBar result={result} onSignIn={onSignIn} />
      </div>
      <Disclaimer ar={result.disclaimer_ar} en={result.disclaimer_en} />

      {open === "compare" && <CompareSection current={markers} onDone={setComparison} />}
      {open === "doctor" && <DoctorSummary result={result} comparison={comparison} />}

      {groups > 0 ? <PanelTabs panels={result.panels} source={result.source} size={result.source_size} onConfirm={confirm} /> : (
        <p className="rounded-2xl border border-line bg-surface p-5">
          {t("We could not find any tests we know in this photo. Please try a clearer photo of the page.",
            "مقدرناش نلاقي تحاليل نعرفها في الصورة دي. جرّب صورة أوضح للورقة.")}
        </p>
      )}

      {result.unknown.length > 0 && (
        <section className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-semibold"><HelpCircle size={18} aria-hidden /> {t("Tests we don't cover yet", "تحاليل مش في جدولنا لسه")}</h2>
          <ul className="mt-3 divide-y divide-line">
            {result.unknown.map((u, i) => (
              <li key={i} className="flex justify-between gap-3 py-2 text-sm">
                <span dir="ltr" className="font-sans">{u.name}</span>
                <span dir="ltr" className="font-display">{formatNumber(u.value)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted">
            {t("We found these on your report but can't explain them yet. Please ask your doctor about them.", result.unknown[0].text_ar)}
          </p>
        </section>
      )}

      <section className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="flex items-center gap-2 font-semibold"><MessageCircleQuestion size={18} aria-hidden /> {t("Questions to ask your doctor", "أسئلة تسألها لدكتورك")}</h2>
        <ol className="mt-3 list-decimal space-y-2 ps-5 text-sm">
          {(lang === "ar" ? result.questions_ar : result.questions_en).map((q) => <li key={q}>{q}</li>)}
        </ol>
      </section>

      <Disclaimer ar={result.disclaimer_ar} en={result.disclaimer_en} />

      <div className="flex flex-wrap gap-3">
        <button onClick={onBack} className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium hover:border-primary">
          <ArrowLeft size={16} className="rtl:rotate-180" aria-hidden /> {t("How we cleaned the photo", "إزاي نضّفنا الصورة")}
        </button>
        <button onClick={onNew} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary/90">
          {t("Analyze another report", "حلّل تقرير تاني")}
        </button>
      </div>
    </section>
  );
}
