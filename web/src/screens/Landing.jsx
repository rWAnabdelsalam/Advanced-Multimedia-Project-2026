// Screen 0: the landing page. What Lab Fahmi does, how it works and why it is safe, then sends the user to Analyze.
import {
  ArrowRight, Camera, Wand2, ScanText, ListChecks, Languages, Volume2, Database, Users, HeartPulse,
  UserRound, Stethoscope, BookOpen, ShieldCheck, AlertTriangle, CheckCircle2, HelpCircle, FileText, LineChart,
} from "lucide-react";
import RangeBar from "../components/RangeBar.jsx";
import { useLang } from "../i18n.js";

function Section({ id, eyebrow, title, intro, children }) {
  return (
    <section id={id} className="scroll-mt-20 space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">{eyebrow}</p>
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
        {intro && <p className="mt-2 max-w-2xl text-muted">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

const Card = ({ className = "", children }) => (
  <div className={`rounded-2xl border border-line bg-surface p-5 ${className}`}>{children}</div>
);

export default function Landing({ onStart }) {
  const { t } = useLang();
  const Start = ({ big }) => (
    <button onClick={onStart}
      className={`inline-flex items-center gap-2 rounded-full bg-primary font-semibold text-white shadow-sm transition hover:bg-primary/90 ${big ? "px-7 py-3.5 text-lg" : "px-5 py-2.5"}`}>
      {t("Analyze my report", "حلّل تقريري")} <ArrowRight size={18} className="rtl:rotate-180" aria-hidden />
    </button>
  );

  const audience = [
    [UserRound, t("Older patients", "كبار السن"), t("The main user. Big text, Arabic by default, a voice summary, one result at a time.", "المستخدم الأساسي. خط كبير، عربي، ملخص صوتي، ونتيجة واحدة في المرة.")],
    [Users, t("Families and caregivers", "الأهل واللي بيرعوا المريض"), t("Save results for each family member and follow their changes over time.", "يحفظوا نتايج كل فرد في العيلة ويتابعوا التغيير مع الوقت.")],
    [BookOpen, t("People who find medical English hard", "اللي بيلاقوا الإنجليزي الطبي صعب"), t("Every test explained in plain Egyptian Arabic or simple English.", "كل تحليل متشرح بالمصري البسيط أو بإنجليزي سهل.")],
    [Stethoscope, t("Doctors (indirectly)", "الدكاترة (بشكل غير مباشر)"), t("Patients arrive with a one-page summary and clear questions.", "المريض بييجي بملخص في صفحة واحدة وأسئلة واضحة.")],
  ];

  const flow = [
    [Camera, t("Photo", "صورة"), t("Snap your report or pick a file", "صوّر التقرير أو اختار ملف")],
    [Wand2, t("Clean", "تنضيف"), t("We straighten and sharpen the photo", "بنعدّل الصورة ونوضّحها")],
    [ScanText, t("Read", "قراية"), t("We read every test name and number", "بنقرا اسم كل تحليل ورقمه")],
    [ListChecks, t("Rate", "تقييم"), t("Low, normal or high, by your sex", "واطي ولا طبيعي ولا عالي، حسب النوع")],
    [Languages, t("Explain", "شرح"), t("What it means, in plain words", "معناه إيه، بكلام بسيط")],
    [Volume2, t("Listen", "اسمع"), t("An Egyptian Arabic voice summary", "ملخص صوتي بالمصري")],
    [Database, t("Save", "احفظ"), t("Optional: follow changes over time", "اختياري: تابع التغيير مع الوقت")],
  ];

  const sampleMarker = { range: [70, 140], value: 99 };

  return (
    <div className="space-y-16">
      {/* HERO: the problem first, then one clear action */}
      <section className="rounded-3xl bg-primary/5 px-5 py-10 text-center sm:px-10">
        <p className="text-sm font-semibold text-primary">{t("Lab Fahmi · لاب فاهمي", "لاب فاهمي · Lab Fahmi")}</p>
        <h1 className="mx-auto mt-3 max-w-2xl font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
          {t("Your lab results reach you days before your doctor does, written in medical English that is hard to understand?",
            "ورقة التحاليل بتوصلك قبل ما تشوف الدكتور بأيام، ومكتوبة بالإنجليزي بكلام طبي صعب تفهمه؟")}
        </h1>
        <p className="mt-4 font-display text-2xl font-bold text-primary sm:text-3xl">{t("We solved it for you!", "حلّينالك المشكلة!")}</p>
        <p className="mx-auto mt-3 max-w-xl text-muted">
          {t("Lab Fahmi reads a photo of your report, checks every number against its normal range, and explains it in plain Arabic or English, with a voice summary.",
            "صوّر الورقة، ولاب فاهمي يقولك كل رقم طبيعي ولا لأ، ويشرحلك معناه بكلام بسيط، وكمان يقراهولك بصوت.")}
        </p>
        <div className="mt-7 flex flex-col items-center gap-3">
          <Start big />
          <nav className="mt-2 flex flex-wrap justify-center gap-2 text-sm">
            {[["how", t("How it works", "بيشتغل إزاي")], ["visuals", t("What you will see", "هتشوف إيه")], ["privacy", t("Privacy", "الخصوصية")]].map(([id, label]) => (
              <a key={id} href={`#${id}`} className="rounded-full border border-line bg-surface px-3 py-1 text-ink/80 hover:border-primary hover:text-primary">{label}</a>
            ))}
          </nav>
          <p className="text-xs text-muted">{t("Free. No account needed. Your photo never leaves your phone.", "مجاني. من غير حساب. صورتك مش بتخرج من موبايلك.")}</p>
        </div>
      </section>

      {/* PROBLEM & AUDIENCE */}
      <Section id="problem" eyebrow={t("Why Lab Fahmi", "ليه لاب فاهمي")}
        title={t("Lab reports are hard to read on your own", "تقارير التحاليل صعب تتقري لوحدك")}>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            [t("One test, many names", "تحليل واحد وأسامي كتير"), t("ALT, SGPT and GPT are the same test. Lab Fahmi knows them all.", "ALT و SGPT و GPT نفس التحليل. لاب فاهمي عارفهم كلهم.")],
            [t("Ranges depend on you", "المعدل بيعتمد عليك"), t("Some normal ranges differ for men and women. We use the right one.", "بعض المعدلات بتختلف للرجالة والستات. بنستخدم الصح.")],
            [t("Days until your doctor", "أيام لحد الدكتور"), t("Understand your results today, and arrive with the right questions.", "افهم نتايجك النهارده، وروح للدكتور بالأسئلة الصح.")],
          ].map(([title, text]) => (
            <Card key={title}><p className="font-semibold">{title}</p><p className="mt-1 text-sm text-muted">{text}</p></Card>
          ))}
        </div>
        <h3 className="pt-2 font-display text-lg font-semibold">{t("Who it is for", "معمول لمين")}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {audience.map(([Icon, title, text]) => (
            <Card key={title} className="flex gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon size={20} aria-hidden /></span>
              <div><p className="font-semibold">{title}</p><p className="text-sm text-muted">{text}</p></div>
            </Card>
          ))}
        </div>
      </Section>

      {/* HOW IT WORKS */}
      <Section id="how" eyebrow={t("How it works", "بيشتغل إزاي")}
        title={t("From a phone photo to a clear explanation", "من صورة موبايل لشرح واضح")}>
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {flow.map(([Icon, title, text], i) => (
            <li key={title} className="rounded-2xl border border-line bg-surface p-3 text-center">
              <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-primary text-white"><Icon size={18} aria-hidden /></span>
              <p className="mt-2 font-semibold">{i + 1}. {title}</p>
              <p className="mt-1 text-xs text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* WHAT YOU WILL SEE */}
      <Section id="visuals" eyebrow={t("What you will see", "هتشوف إيه")}
        title={t("Results you can understand at a glance", "نتايج تفهمها من أول نظرة")}
        intro={t("One idea per screen: a short summary first, then one card per test, grouped by body system.", "فكرة واحدة في كل شاشة: ملخص قصير الأول، وبعدين كارت لكل تحليل، متقسمين حسب الجهاز.")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <div className="flex items-baseline justify-between">
              <p className="font-semibold">{t("Random glucose", "السكر العشوائي")}</p>
              <p className="font-display text-xl font-semibold">99 <span className="text-sm font-normal text-muted">mg/dL</span></p>
            </div>
            <p className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-normal"><CheckCircle2 size={16} aria-hidden /> {t("Normal", "طبيعي")}</p>
            <div className="mt-3"><RangeBar marker={sampleMarker} tone="normal" /></div>
            <p className="mt-3 text-sm text-muted">{t("Range bar: where your number sits between low and high.", "شريط المعدل: رقمك فين بين الواطي والعالي.")}</p>
          </Card>
          <div className="grid gap-3">
            {[
              [CheckCircle2, t("Colour and words together", "لون وكلام مع بعض"), t("\"Higher than normal\" in red, never colour alone, so it works for colour-blind users.", "\"أعلى من الطبيعي\" بالأحمر، عمره ما بيكون لون بس، عشان يناسب اللي عندهم عمى ألوان.")],
              [LineChart, t("Trend line per test", "خط التغيير لكل تحليل"), t("Saved results show how a value changes over months.", "النتايج المحفوظة بتوريك الرقم بيتغير إزاي على شهور.")],
              [ScanText, t("Where the number came from", "الرقم جه منين"), t("A box on your photo shows exactly what was read, so you can check it.", "مربع على صورتك بيوريك قرينا إيه بالظبط، عشان تتأكد.")],
              [FileText, t("A view for your doctor", "نسخة لدكتورك"), t("A one-page summary with only the values and flags a doctor needs.", "ملخص في صفحة واحدة فيه الأرقام والتنبيهات اللي الدكتور محتاجها بس.")],
              [Wand2, t("Before and after cleaning", "قبل وبعد التنضيف"), t("See each image processing step the app applied.", "شوف كل خطوة معالجة اتعملت على الصورة.")],
            ].map(([Icon, title, text]) => (
              <div key={title} className="flex gap-3 rounded-xl border border-line bg-surface p-3">
                <Icon size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden />
                <div><p className="text-sm font-semibold">{title}</p><p className="text-sm text-muted">{text}</p></div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* WHAT IT HELPS YOU DO */}
      <Section id="actions" eyebrow={t("What it helps you do", "بيساعدك تعمل إيه")}
        title={t("Every finding leads to a clear next step", "كل نتيجة ليها خطوة جاية واضحة")}>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            [AlertTriangle, "text-abnormal", t("A dangerous value", "رقم خطير"), t("A red alert tells you to contact your doctor today.", "تنبيه أحمر بيقولك كلّم دكتورك النهارده.")],
            [HelpCircle, "text-edge", t("An unsure reading", "قراءة مش أكيدة"), t("You confirm or correct the number before it is rated.", "بتأكد الرقم أو تصححه قبل ما يتقيّم.")],
            [Camera, "text-primary", t("A bad photo", "صورة وحشة"), t("Specific tips to retake it: more light, hold steady, get closer.", "نصايح محددة: نور أكتر، ثبّت إيدك، قرّب.")],
            [Stethoscope, "text-primary", t("A result outside the range", "نتيجة برا المعدل"), t("Ready-made questions to ask your doctor.", "أسئلة جاهزة تسألها لدكتورك.")],
            [FileText, "text-primary", t("Your doctor visit", "زيارة الدكتور"), t("A one-page summary and a PDF to share.", "ملخص في صفحة واحدة و PDF تبعته.")],
            [HeartPulse, "text-primary", t("Following up", "المتابعة"), t("Save results per family member and compare with last time.", "احفظ النتايج لكل فرد في العيلة وقارن بالمرة اللي فاتت.")],
          ].map(([Icon, color, when, then]) => (
            <Card key={when} className="flex gap-4">
              <Icon size={22} className={`mt-0.5 shrink-0 ${color}`} aria-hidden />
              <div><p className="text-sm text-muted">{when}</p><p className="font-semibold">{then}</p></div>
            </Card>
          ))}
        </div>
      </Section>

      {/* PRIVACY */}
      <Section id="privacy" eyebrow={t("Privacy & safety", "الخصوصية والأمان")}
        title={t("Your report stays yours", "تقريرك بيفضل ليك")}>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            [ShieldCheck, t("Your photo never leaves your phone", "صورتك مش بتخرج من موبايلك"), t("Reading happens inside your browser. Nothing is uploaded or stored.", "القراية بتحصل جوه المتصفح. مفيش حاجة بتترفع ولا بتتحفظ.")],
            [UserRound, t("No account needed", "من غير حساب"), t("Sign in only if you want to save results. You can delete everything anytime.", "اعمل حساب بس لو عايز تحفظ النتايج. وتقدر تمسح كل حاجة في أي وقت.")],
            [HelpCircle, t("We ask before we guess", "بنسأل قبل ما نخمّن"), t("If a number is unclear, you confirm it before it is rated.", "لو رقم مش واضح، بتأكده إنت قبل ما يتقيّم.")],
            [Stethoscope, t("Explains, never diagnoses", "بيشرح، مش بيشخّص"), t("Lab Fahmi helps you understand. Your doctor makes the decisions.", "لاب فاهمي بيساعدك تفهم. القرار لدكتورك.")],
          ].map(([Icon, title, text]) => (
            <Card key={title} className="flex gap-4">
              <Icon size={22} className="mt-0.5 shrink-0 text-primary" aria-hidden />
              <div><p className="font-semibold">{title}</p><p className="text-sm text-muted">{text}</p></div>
            </Card>
          ))}
        </div>
      </Section>

      {/* CLOSING CTA */}
      <section className="rounded-3xl bg-primary px-5 py-10 text-center text-white sm:px-10">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">{t("Try it with your own report", "جرّبه على تقريرك")}</h2>
        <p className="mx-auto mt-2 max-w-md text-white/80">{t("Or use our sample report if you don't have one with you.", "أو استخدم التقرير التجريبي لو مامعاكش واحد.")}</p>
        <button onClick={onStart} className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-lg font-semibold text-primary hover:bg-white/90">
          {t("Analyze my report", "حلّل تقريري")} <ArrowRight size={18} className="rtl:rotate-180" aria-hidden />
        </button>
        <p className="mx-auto mt-6 max-w-lg text-xs text-white/70">
          {t("Lab Fahmi explains, it does not diagnose. Not a medical device. Always review your results with your doctor.",
            "لاب فاهمي بيشرح، مش بيشخّص. مش جهاز طبي. راجع نتايجك دايمًا مع دكتورك.")}
        </p>
      </section>
    </div>
  );
}
