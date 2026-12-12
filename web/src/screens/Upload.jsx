// Screen 1: choose or take a photo of the report, then send it to the backend.
import { useState } from "react";
import { Camera, Check, ImageUp, Loader2, ArrowRight } from "lucide-react";
import { analyzeReport } from "../api.js";
import { useLang } from "../i18n.js";
import DropZone from "../components/DropZone.jsx";
import SexPicker from "../components/SexPicker.jsx";
import PhotoTips from "../components/PhotoTips.jsx";

// Input: onResult(data), called with the backend JSON when the analysis is done.
export default function Upload({ onResult }) {
  const { t } = useLang();
  const [file, setFile] = useState(null);
  const [sex, setSex] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(null); // the step running now (see STAGES)
  const [error, setError] = useState("");

  // Load our synthetic demo report (no real patient data), handy for demos.
  async function loadSample() {
    const blob = await (await fetch("/samples/sample_report.jpg")).blob();
    setFile(new File([blob], "sample_report.jpg", { type: "image/jpeg" }));
  }

  // Send the photo; show a spinner while waiting and a message if something fails.
  async function submit() {
    setBusy(true);
    setError("");
    try {
      onResult(await analyzeReport(file, sex, setStage));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      setStage(null);
    }
  }

  const STAGES = [
    ["quality", t("Checking image quality", "بنشوف الصورة واضحة ولا لأ")],
    ["clean", t("Cleaning and straightening your photo", "بننضّف الصورة ونعدّل ميلها")],
    ["read", t("Reading test names and numbers", "بنقرا أسماء التحاليل والأرقام")],
    ["check", t("Checking uncertain readings", "بنراجع الأرقام اللي مش متأكدين منها")],
    ["explain", t("Preparing your explanation", "بنجهّز الشرح")],
  ];
  const at = STAGES.findIndex(([key]) => key === stage);
  const pick = "inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium hover:border-primary";
  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {t("Understand your blood test", "افهم نتائج تحاليلك")}
        </h1>
        <p className="mt-2 text-muted">
          {t("We extract blood test values from your report and help you verify and understand them in simple language.",
            "بنطلّع أرقام التحاليل من ورقتك، ونساعدك تتأكد منها وتفهمها بكلام بسيط.")}
        </p>
      </div>

      <DropZone file={file} onFile={setFile} />

      <div className="flex flex-wrap gap-3">
        <label className={pick}>
          <Camera size={18} aria-hidden /> {t("Take a photo", "صوّر دلوقتي")}
          <input type="file" accept="image/*" capture="environment" className="sr-only"
            onChange={(e) => e.target.files[0] && setFile(e.target.files[0])} />
        </label>
        <label className={pick}>
          <ImageUp size={18} aria-hidden /> {t("Choose a file", "اختار صورة")}
          <input type="file" accept="image/*" className="sr-only"
            onChange={(e) => e.target.files[0] && setFile(e.target.files[0])} />
        </label>
        <button onClick={loadSample} className="px-2 text-sm font-medium text-primary underline-offset-4 hover:underline">
          {t("Try a sample report", "جرّب بتقرير تجريبي")}
        </button>
      </div>

      <SexPicker value={sex} onChange={setSex} />

      {error && <p role="alert" className="rounded-xl bg-abnormal/10 px-4 py-3 text-sm text-abnormal">{error}</p>}

      <button onClick={submit} disabled={!file || busy}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-medium text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto">
        {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <ArrowRight size={18} className="rtl:rotate-180" aria-hidden />}
        {busy ? t("Reading your report...", "بنقرا التقرير...") : t("Explain my results", "اشرحلي النتايج")}
      </button>

      {busy && at >= 0 && (
        <ol aria-live="polite" className="space-y-2 rounded-2xl border border-line bg-surface p-4 text-sm">
          {STAGES.map(([key, label], i) => (
            <li key={key} className={`flex items-center gap-2 ${i > at ? "text-muted" : "text-ink"}`}>
              {i < at ? <Check size={16} className="text-primary" aria-hidden />
                : i === at ? <Loader2 size={16} className="animate-spin text-primary" aria-hidden />
                  : <span className="inline-block h-4 w-4 rounded-full border border-line" aria-hidden />}
              <span className={i === at ? "font-medium" : ""}>{label}</span>
            </li>
          ))}
        </ol>
      )}

      <PhotoTips />
    </section>
  );
}
