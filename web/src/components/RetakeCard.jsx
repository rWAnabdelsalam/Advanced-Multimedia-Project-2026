// Shown when the quality check rejects the photo: says what is wrong and how to fix it.
import { CameraOff, RotateCcw } from "lucide-react";
import { useLang } from "../i18n.js";

// Input: the quality object from the backend and onRetake() to go back to upload.
export default function RetakeCard({ quality, onRetake }) {
  const { lang, t } = useLang();
  const messages = lang === "ar" ? quality.messages_ar : quality.messages_en;
  return (
    <section className="rounded-2xl border border-abnormal/30 bg-surface p-6">
      <CameraOff className="text-abnormal" size={28} aria-hidden />
      <h1 className="mt-3 font-display text-2xl font-semibold">{t("Please take the photo again", "من فضلك صوّر تاني")}</h1>
      <ul className="mt-3 space-y-1 text-ink">
        {messages.map((m) => <li key={m}>{m}</li>)}
      </ul>
      <p className="mt-4 text-xs text-muted">
        {t("Sharpness", "الوضوح")} {Math.round(quality.sharpness)} ({t("needs", "محتاج")} 40+) · {t("Brightness", "الإضاءة")} {Math.round(quality.brightness)} ({t("needs", "محتاج")} 60+)
        · {t("Size", "المقاس")} <span dir="ltr">{quality.size[0]}×{quality.size[1]} px</span>
      </p>
      <button onClick={onRetake} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-medium text-white hover:bg-primary/90">
        <RotateCcw size={18} aria-hidden /> {t("Try another photo", "جرّب صورة تانية")}
      </button>
    </section>
  );
}
