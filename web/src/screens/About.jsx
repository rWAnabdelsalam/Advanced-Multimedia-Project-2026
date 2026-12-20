// Screen 4: how Lab Fahmi works in 5 steps, where the data comes from, and privacy.
import { Camera, Wand2, ScanText, ListChecks, Languages, Lock, Database } from "lucide-react";
import { useLang } from "../i18n.js";

export default function About() {
  const { t } = useLang();
  const steps = [
    { icon: Camera, title: t("Check the photo", "نتأكد من الصورة"), text: t("We check that the photo is sharp, bright enough and big enough. If not, we tell you how to retake it.", "بنشوف الصورة واضحة ومنورة وكبيرة كفاية. لو لأ، بنقولك تصوّر إزاي تاني.") },
    { icon: Wand2, title: t("Clean the image", "ننضّف الصورة"), text: t("OpenCV turns it black and white, removes grain, straightens it and lifts shadows.", "OpenCV بيحوّلها أبيض وأسود، ويشيل النمش، ويعدّل الميل، ويشيل الضل.") },
    { icon: ScanText, title: t("Read the text", "نقرا الكلام"), text: t("Tesseract OCR turns the clean image into lines of text.", "Tesseract OCR بيحوّل الصورة النضيفة لسطور مكتوبة.") },
    { icon: ListChecks, title: t("Find and rate the numbers", "نلاقي الأرقام ونقيّمها"), text: t("We find each test name and its number, then compare it with the normal range using rules we wrote.", "بنلاقي اسم كل تحليل ورقمه، ونقارنه بالمعدل الطبيعي بقواعد إحنا كاتبينها.") },
    { icon: Languages, title: t("Explain it simply", "نشرحلك ببساطة"), text: t("Each test gets a plain explanation of what it measures and what your number means, plus an Egyptian Arabic audio summary.", "كل تحليل ليه شرح بسيط بيقيس إيه ورقمك معناه إيه، وكمان ملخص صوتي بالمصري.") },
  ];
  const sources = [
    [t("Clinical Laboratory Test Reports", "تقارير معامل حقيقية"), t("Abdelmaksoud, Gadallah, Asad. Mendeley Data, 2022. 260 reports from 24 Egyptian labs. CC BY 4.0.", "عبد المقصود، جاد الله، أسعد. Mendeley Data، 2022. 260 تقرير من 24 معمل مصري. CC BY 4.0.")],
    [t("Synthetic reports", "تقارير تجريبية"), t("30 practice reports made by our own script, with no real patient data.", "30 تقرير عملناهم بسكريبت بتاعنا، من غير بيانات مرضى حقيقيين.")],
    [t("Reference ranges", "المعدلات الطبيعية"), "MedlinePlus (NLM), Mayo Clinic Laboratories, NCEP ATP III, ADA Standards of Care, Endocrine Society."],
  ];

  return (
    <section className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{t("How Lab Fahmi works", "لاب فاهمي بيشتغل إزاي")}</h1>
        <p className="mt-2 text-muted">{t("Image processing plus rules we wrote ourselves. No AI guesses your results.", "معالجة صور وقواعد إحنا كاتبينها. مفيش ذكاء اصطناعي بيخمّن نتايجك.")}</p>
      </div>

      <ol className="space-y-3">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="flex gap-4 rounded-2xl border border-line bg-surface p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon size={20} aria-hidden /></span>
            <div>
              <h2 className="font-display font-semibold">{i + 1}. {title}</h2>
              <p className="text-sm text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <section>
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Database size={20} aria-hidden /> {t("Data sources", "مصادر البيانات")}</h2>
        <dl className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface">
          {sources.map(([name, detail]) => (
            <div key={name} className="p-4">
              <dt className="font-medium">{name}</dt>
              <dd className="text-sm text-muted">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Lock size={20} aria-hidden /> {t("Privacy", "الخصوصية")}</h2>
        <ul className="mt-3 list-disc space-y-2 ps-5 text-sm text-ink/90">
          {[
            [t("Your photo stays on your device.", "صورتك بتفضل على جهازك."),
              t("Checking, cleaning and reading the photo all run inside your browser (OpenCV.js and Tesseract.js). The photo is never uploaded or saved.",
                "فحص الصورة وتنضيفها وقرايتها كله بيحصل جوه المتصفح (OpenCV.js و Tesseract.js). الصورة عمرها ما بتترفع ولا بتتحفظ.")],
            [t("Only the voice uses an outside service.", "الصوت بس هو اللي بيستخدم خدمة برا."),
              t("When you press \"Listen\", the short spoken summary text (test names, your numbers and whether they are normal, with no name or photo) is sent through our server to Google Gemini to turn it into speech. Nothing is sent if you don't press it.",
                "لما تدوس \"اسمع\"، نص الملخص الصوتي (أسماء التحاليل وأرقامك وطبيعية ولا لأ، من غير اسمك ولا صورتك) بيتبعت من خلال السيرفر بتاعنا لـ Google Gemini عشان يتحوّل لصوت. لو مادوستش، مفيش حاجة بتتبعت.")],
            [t("Guest mode saves nothing.", "وضع الضيف مش بيحفظ حاجة."),
              t("Without an account, your results disappear when you close the page.", "من غير حساب، نتايجك بتختفي لما تقفل الصفحة.")],
            [t("Signed in: only what you save.", "لو عامل حساب: اللي بتحفظه بس."),
              t("Your email, a salted password hash, the names you give each person, and the numbers of results you press \"Save\" on (date, sex, tests, values). Stored in a Neon Postgres database. Never the photo.",
                "إيميلك، وباسورد متشفّر، والأسامي اللي بتديها لكل شخص، وأرقام النتايج اللي بتدوس \"احفظ\" عليها (التاريخ والنوع والتحاليل والأرقام). محفوظين في قاعدة بيانات Neon Postgres. الصورة أبدًا.")],
            [t("You can delete it.", "تقدر تمسحها."),
              t("In \"My records\" you can delete one result, a person with all their results, or your whole account.",
                "من \"نتايجي\" تقدر تمسح نتيجة واحدة، أو شخص بكل نتايجه، أو حسابك كله.")],
          ].map(([head, text]) => <li key={head}><b>{head}</b> {text}</li>)}
        </ul>
        <p className="mt-3 text-sm text-muted">{t("Lab Fahmi explains, it does not diagnose. It is an independent project, not a medical device. Please review your results with your doctor.",
          "لاب فاهمي بيشرح، مش بيشخّص. ده مشروع مستقل، مش جهاز طبي. من فضلك راجع نتايجك مع دكتورك.")}</p>
      </section>
    </section>
  );
}
