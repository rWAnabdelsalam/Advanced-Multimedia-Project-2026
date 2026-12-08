// The disclaimer shown at the end of every results screen, in Arabic and English.
import { Stethoscope } from "lucide-react";
import { useLang } from "../i18n.js";

// Input: the Arabic and English disclaimer text from the backend.
export default function Disclaimer({ ar, en }) {
  const { lang } = useLang();
  return (
    <aside className="flex gap-3 rounded-2xl bg-ink/5 p-4">
      <Stethoscope size={20} className="mt-1 shrink-0 text-muted" aria-hidden />
      <div>
        <p className="font-medium">{lang === "ar" ? ar : en}</p>
      </div>
    </aside>
  );
}
