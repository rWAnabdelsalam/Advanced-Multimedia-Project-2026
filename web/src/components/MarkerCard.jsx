// One card per marker: name, value, status chip, range bar, a plain sentence about the result,
// and "What is this test?" so people who never heard of AST or TSH understand what it measures.
import { useState } from "react";
import { AlertTriangle, Eye, Info } from "lucide-react";
import ConfirmValue from "./ConfirmValue.jsx";
import SourceView from "./SourceView.jsx";
import RangeBar from "./RangeBar.jsx";
import { formatNumber, rangeSource, statusOf, TONE, verdict } from "./status.js";
import { useLang } from "../i18n.js";

// Input: one marker result, the page image + size (for "see where it was read"), onConfirm(marker, value).
export default function MarkerCard({ marker, source, size, onConfirm }) {
  const { lang, t } = useLang();
  const [showSource, setShowSource] = useState(false);
  const { tone, label } = statusOf(marker, t);
  const style = TONE[tone];
  const about = lang === "ar" ? marker.about_ar : marker.about_en;

  return (
    <article className={`min-w-0 break-words rounded-2xl border bg-surface p-4 sm:p-5 ${style.border}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold">{lang === "ar" ? marker.name_ar : marker.name_en}</h3>
          <p dir={lang === "ar" ? "ltr" : "rtl"} className="text-start font-sans text-xs text-muted">{lang === "ar" ? marker.name_en : marker.name_ar}</p>
        </div>
        <p dir="ltr" className="shrink-0 font-display">
          <span className="text-2xl font-semibold">{marker.qualifier}{formatNumber(marker.value)}</span>
          <span className="ml-1 text-xs text-muted">{marker.unit}</span>
        </p>
      </div>

      <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${style.soft} ${style.text}`}>{label}</span>
      {!marker.uncertain && <RangeBar marker={marker} tone={tone} />}

      {marker.uncertain && (
        <p className={`mt-2 flex items-start gap-1.5 text-sm font-medium ${marker.verify_urgent ? "text-abnormal" : "text-ink"}`}>
          <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden /> {lang === "ar" ? marker.note_ar : marker.note_en}
        </p>
      )}
      <p className="mt-2 text-sm font-medium text-ink">{verdict(marker, t)}</p>
      <p className="mt-0.5 text-xs text-muted">{rangeSource(marker, t)}</p>
      {lang === "ar" && !marker.uncertain && (marker.status !== "normal" || marker.near_edge) && <p className="mt-1 text-sm text-ink/90">{marker.text_ar}</p>}
      {about && (
        <div className="mt-3 flex gap-2 rounded-xl bg-primary/5 p-3 text-sm text-ink/90">
          <Info size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden />
          <p><b className="text-primary">{t("What is this test? ", "يعني إيه التحليل ده؟ ")}</b>{about}</p>
        </div>
      )}
      {marker.box && source && (
        <button onClick={() => setShowSource(!showSource)} className="mt-2 inline-flex items-center gap-1 text-xs text-muted hover:text-primary">
          <Eye size={13} aria-hidden /> {showSource ? t("Hide", "اخفي المكان") : t("Show where we read it on the paper", "شوف مكانه في الورقة")}
        </button>
      )}
      {showSource && <SourceView marker={marker} source={source} size={size} />}
      {marker.uncertain && marker.unit_ok !== false && onConfirm && <ConfirmValue marker={marker} onConfirm={(v) => onConfirm(marker, v)} />}
    </article>
  );
}
