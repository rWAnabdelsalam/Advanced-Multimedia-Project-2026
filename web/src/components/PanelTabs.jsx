// Tabs, one per detected panel (CBC, Liver, Thyroid...). A small red count shows values needing attention.
import { useState } from "react";
import MarkerCard from "./MarkerCard.jsx";
import { useLang } from "../i18n.js";

// Input: the list of panels, plus the page image/size and onConfirm for the source view.
export default function PanelTabs({ panels, source, size, onConfirm }) {
  const { lang, t } = useLang();
  const [active, setActive] = useState(panels[0]?.id);
  const current = panels.find((p) => p.id === active) || panels[0];
  if (!current) return null;

  return (
    <section>
      <div role="tablist" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {panels.map((p) => {
          const flagged = p.markers.filter((m) => m.status === "low" || m.status === "high").length;
          const toCheck = p.markers.filter((m) => m.uncertain).length;
          const selected = p.id === current.id;
          return (
            <button key={p.id} role="tab" aria-selected={selected} onClick={() => setActive(p.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-sm transition-colors ${
                selected ? "border-primary bg-primary text-white" : "border-line bg-surface text-muted hover:text-ink"
              }`}>
              {lang === "ar" ? p.ar : p.en}
              {flagged > 0 && (
                <span className={`rounded-full px-1.5 font-display text-xs ${selected ? "bg-white text-abnormal" : "bg-abnormal text-white"}`}>
                  {flagged}
                </span>
              )}
              {toCheck > 0 && (
                <span title={t("to check", "محتاج مراجعة")} className={`rounded-full border border-dashed px-1.5 font-display text-xs ${selected ? "border-white text-white" : "border-ink/50 text-ink"}`}>
                  ?{toCheck}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-muted">{lang === "ar" ? current.en : current.ar}</p>
      <div role="tabpanel" className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-3">
        {current.markers.length === 0 && (
          <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-muted">
            {t("We found this test group on the paper but could not read its numbers. Please try a clearer photo.", "لقينا اسم التحليل ده في الورقة بس مقدرناش نقرا أرقامه. جرّب صورة أوضح.")}
          </p>
        )}
        {current.markers.map((m) => <MarkerCard key={m.marker} marker={m} source={source} size={size} onConfirm={onConfirm} />)}
      </div>
    </section>
  );
}
