// Short tips for taking a photo the app can read.
import { Sun, Focus, Maximize, ShieldCheck } from "lucide-react";
import { useLang } from "../i18n.js";

export default function PhotoTips() {
  const { t } = useLang();
  const tips = [
    { icon: Sun, text: t("Use good, even light. No flash, and no shadow from your phone.", "صوّر في نور كويس. من غير فلاش، ومن غير ضل الموبايل على الورقة.") },
    { icon: Focus, text: t("Hold the phone still and tap the screen on the numbers to focus.", "ثبّت الموبايل واضغط على الشاشة عند الأرقام عشان تبقى واضحة.") },
    { icon: Maximize, text: t("Keep the page flat and let it fill the whole photo.", "خلّي الورقة مفرودة ومالية الصورة كلها.") },
    { icon: ShieldCheck, text: t("Your photo is read and then deleted. It is never saved.", "الصورة بتتقرا وبعدين بتتمسح. عمرها ما بتتحفظ.") },
  ];
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="font-display text-base font-semibold">{t("Tips for a clear photo", "نصايح عشان الصورة تطلع واضحة")}</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {tips.map(({ icon: Icon, text }) => (
          <li key={text} className="flex gap-3 text-sm text-muted">
            <Icon size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden />
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
}
