// Screen 2: show what OpenCV did to the photo (our multimedia showcase), or ask for a retake.
import { ArrowRight, RotateCcw } from "lucide-react";
import RetakeCard from "../components/RetakeCard.jsx";
import { useLang } from "../i18n.js";

// Input: the backend result, onNext() to see results, onRetake() to try another photo.
export default function Processing({ result, onNext, onRetake }) {
  const { t } = useLang();
  if (!result.quality.ok) return <RetakeCard quality={result.quality} onRetake={onRetake} />;
  const { stages, quality, skew_angle, panels } = result;
  const found = panels.reduce((sum, p) => sum + p.markers.length, 0);
  // Each OpenCV stage the backend returns, with a one-line explanation.
  const steps = [
    { key: "gray", title: t("1. Black and white", "١. أبيض وأسود"), text: t("Colours removed: reading text only needs light and dark.", "شلنا الألوان: قراية الكلام محتاجة فاتح وغامق بس.") },
    { key: "straight", title: t("2. Cleaned and straightened", "٢. تنضيف وتعديل الميل"), text: t("Camera grain removed and the tilt corrected.", "شلنا النمش بتاع الكاميرا وعدّلنا ميل الورقة.") },
    { key: "contrast", title: t("3. Shadows lifted", "٣. شيل الضل"), text: t("Dark corners brightened, one small area at a time (CLAHE).", "فتّحنا الأماكن الضلمة حتة حتة (CLAHE).") },
    { key: "threshold", title: t("4. Ready to read", "٤. جاهزة للقراية"), text: t("Pure black text on white, ready for the text reader (OCR).", "كلام أسود على أبيض، جاهز لبرنامج قراية النص (OCR).") },
  ];
  const stats = [
    [t("Tilt fixed", "الميل اللي اتعدل"), `${skew_angle.toFixed(2)}°`],
    [t("Sharpness", "الوضوح"), Math.round(quality.sharpness)],
    [t("Brightness", "الإضاءة"), Math.round(quality.brightness)],
    [t("Values found", "أرقام لقيناها"), found],
  ];

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{t("How we cleaned your photo", "إزاي نضّفنا صورتك")}</h1>
        <p className="mt-1 text-muted">{t("Before reading the numbers, we clean the photo with OpenCV so the text reader (Tesseract OCR) makes fewer mistakes.",
          "قبل ما نقرا الأرقام، بننضّف الصورة بـ OpenCV عشان برنامج قراية النص (Tesseract OCR) يغلط أقل.")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {[[t("Before", "قبل"), stages.original], [t("After", "بعد"), stages.threshold]].map(([label, src]) => (
          <figure key={label} className="rounded-2xl border border-line bg-surface p-3">
            <img src={src} alt={label} className="aspect-[3/4] w-full rounded-lg object-cover object-top" />
            <figcaption className="mt-2 text-sm font-medium">{label}</figcaption>
          </figure>
        ))}
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-line bg-surface p-3">
            <dt className="text-xs text-muted">{label}</dt>
            <dd dir="ltr" className="text-start font-display text-xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {steps.map((s) => (
          <li key={s.key} className="rounded-xl border border-line bg-surface p-2">
            <img src={stages[s.key]} alt={s.title} className="aspect-square w-full rounded-md object-cover object-top" />
            <p className="mt-2 text-xs font-semibold">{s.title}</p>
            <p className="text-xs text-muted">{s.text}</p>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-3">
        <button onClick={onNext} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-medium text-white hover:bg-primary/90">
          {t("See my results", "شوف نتايجي")} <ArrowRight size={18} className="rtl:rotate-180" aria-hidden />
        </button>
        <button onClick={onRetake} className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-5 py-3 font-medium hover:border-primary">
          <RotateCcw size={18} aria-hidden /> {t("New photo", "صورة جديدة")}
        </button>
      </div>
    </section>
  );
}
