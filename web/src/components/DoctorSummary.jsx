// Shows the doctor-ready summary with Copy and Share buttons. Built on this device: nothing is sent anywhere.
import { useState } from "react";
import { Copy, Share2 } from "lucide-react";
import { doctorSummary } from "../doctorSummary.js";
import { useLang } from "../i18n.js";

// Input: the backend result and the optional comparison.
export default function DoctorSummary({ result, comparison }) {
  const { lang, t } = useLang();
  const text = doctorSummary(result, comparison, lang);
  const [copied, setCopied] = useState(false);
  const btn = "inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/5 px-3 py-1.5 text-sm text-primary hover:bg-primary/10";
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <pre dir="auto" className="max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-background p-3 font-arabic text-sm">{text}</pre>
      <div className="mt-3 flex gap-2">
        <button className={btn} onClick={async () => { await navigator.clipboard.writeText(text); setCopied(true); }}>
          <Copy size={14} aria-hidden /> {copied ? t("Copied ✓", "اتنسخ ✓") : t("Copy", "انسخ")}
        </button>
        {navigator.share && <button className={btn} onClick={() => navigator.share({ title: t("My lab summary", "ملخص تحاليلي"), text })}><Share2 size={14} aria-hidden /> {t("Share", "شارك")}</button>}
      </div>
    </section>
  );
}
