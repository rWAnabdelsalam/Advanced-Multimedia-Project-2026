// The medical disclaimer, shown under the summary and again at the end of every results screen.
import { Stethoscope } from "lucide-react";
import { useLang } from "../i18n.js";

// Input: the Arabic and English disclaimer text from the engine.
export default function Disclaimer({ ar, en }) {
  const { lang, t } = useLang();
  return (
    <aside role="note" className="flex gap-3 rounded-2xl border-2 border-primary/40 bg-primary/5 p-4">
      <Stethoscope size={22} className="mt-0.5 shrink-0 text-primary" aria-hidden />
      <div className="space-y-1">
        <p className="font-semibold text-ink">{lang === "ar" ? ar : en}</p>
        <p className="text-sm text-muted">
          {t("Normal ranges are for adults. They can differ for children, pregnancy, older age and between labs, so your doctor's reading comes first.",
            "المعدلات الطبيعية هنا للكبار، وممكن تختلف للأطفال والحمل وكبار السن ومن معمل للتاني، فكلام دكتورك هو الأساس.")}
        </p>
      </div>
    </aside>
  );
}
