// Optional: upload an older report and see the numbers side by side. The older photo is read
// the same way as the new one (same backend steps), is not saved, and nothing is judged "better" or "worse".
import { useState } from "react";
import { Upload } from "lucide-react";
import { analyzeReport, compareReports } from "../api.js";
import { formatNumber } from "./status.js";
import { useLang } from "../i18n.js";

// Input: the current markers, and onDone(comparison) so the doctor summary can include it.
export default function CompareSection({ current, onDone }) {
  const { lang, t } = useLang();
  const [state, setState] = useState({ busy: false, error: "", data: null });

  async function pick(e) {
    const file = e.target.files[0];
    if (!file) return;
    setState({ busy: true, error: "", data: null });
    try {
      const old = await analyzeReport(file, "");
      if (!old.panels) throw new Error(t("The older photo is not clear enough. Please try a clearer one.", "الصورة القديمة مش واضحة كفاية. جرّب صورة أوضح."));
      const data = await compareReports(old.panels.flatMap((p) => p.markers), current);
      onDone(data);
      setState({ busy: false, error: "", data });
    } catch (err) {
      setState({ busy: false, error: err.message, data: null });
    }
  }

  const { busy, error, data } = state;
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/10">
        <Upload size={16} aria-hidden /> {busy ? t("Comparing...", "بنقارن...") : t("Choose a photo of the older report", "اختار صورة التحليل القديم")}
        <input type="file" accept="image/*" className="hidden" onChange={pick} disabled={busy} />
      </label>
      {error && <p className="mt-3 text-sm text-abnormal">{error}</p>}
      {data && (
        <>
          <p className="mt-4 whitespace-pre-line rounded-xl bg-primary/5 p-3 text-sm">{lang === "ar" ? data.explanation_ar : data.explanation_en}</p>
          <ul className="mt-3 divide-y divide-line">
            {data.rows.map((r) => (
              <li key={r.marker} className="py-3 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{lang === "ar" ? r.name_ar : r.name_en || r.name_ar}</span>
                  <span dir="ltr" className="font-display">
                    {formatNumber(r.prev)} → {formatNumber(r.cur)} <span className="text-xs text-muted">{r.unit}</span>
                    {!r.skip && <span className="ml-2 text-muted">({r.diff > 0 ? "+" : ""}{formatNumber(r.diff)})</span>}
                  </span>
                </div>
                {r.skip ? <p className="mt-1 text-xs text-edge">{lang === "ar" ? r.skip : r.skip_en}</p> : (
                  <div dir="ltr" className="mt-2 space-y-1" aria-hidden>
                    {[[t("Before", "قبل"), r.prev, "bg-muted/50"], [t("Now", "دلوقتي"), r.cur, "bg-primary"]].map(([label, v, color]) => (
                      <div key={label} className="flex items-center gap-2 text-xs text-muted">
                        <span className="w-12">{label}</span>
                        <span className={`h-2 rounded-full ${color}`} style={{ width: `${(Math.abs(v) / Math.max(Math.abs(r.prev), Math.abs(r.cur), 1e-9)) * 70}%` }} />
                      </div>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
