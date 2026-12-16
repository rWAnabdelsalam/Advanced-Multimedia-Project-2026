// Screen 0: the landing page. Explains the project in the rubric's order
// (problem & audience -> tools & architecture -> data -> analysis -> visualization -> actions),
// with charts from our own evaluation, then sends the user to the Analyze screen.
// Every number comes from python/analysis (evaluation_summary.csv, js_results.csv, ocr_results.csv,
// data/markers.json). Re-run compare_versions.py and update CHART DATA below if they change.
import {
  ArrowRight, Camera, Wand2, ScanText, ListChecks, Languages, Volume2, Database, Users, HeartPulse,
  UserRound, Stethoscope, BookOpen, ShieldCheck, AlertTriangle, CheckCircle2, HelpCircle, FileText, LineChart,
} from "lucide-react";
import RangeBar from "../components/RangeBar.jsx";
import { useLang } from "../i18n.js";

// ---------- CHART DATA (measured, not estimated) ----------
// Printed names we collected per test group (data/markers.json aliases): 163 names for 42 tests.
const NAMES_PER_PANEL = [
  ["Complete Blood Count", "صورة الدم", 41, 11], ["Liver", "الكبد", 28, 6], ["Lipids", "الدهون", 16, 4],
  ["Electrolytes", "الأملاح", 15, 4], ["Diabetes", "السكر", 14, 3], ["Kidney", "الكلى", 13, 4],
  ["Vitamins", "الفيتامينات", 11, 2], ["Thyroid", "الغدة الدرقية", 9, 3], ["Iron", "الحديد", 8, 3],
  ["Inflammation", "الالتهاب", 8, 2],
];
// 382 values on 30 synthetic reports, with and without OpenCV cleaning (notebook 2).
const PREPROCESS = { without: { found: 35.6, exact: 29.6 }, with: { found: 98.4, exact: 95.8 } };
// From our analysis notebooks (python/analysis/analysis_table.csv, 382 values on 30 reports).
const VALUES_PER_PANEL = [
  ["Complete Blood Count", "صورة الدم", 99], ["Liver", "الكبد", 60], ["Electrolytes", "الأملاح", 40],
  ["Kidney", "الكلى", 36], ["Diabetes", "السكر", 33], ["Lipids", "الدهون", 32], ["Iron", "الحديد", 27],
  ["Inflammation", "الالتهاب", 22], ["Thyroid", "الغدة الدرقية", 21], ["Vitamins", "الفيتامينات", 12],
];
// True low / normal / high per group (low, normal, high).
const STATUS_PER_PANEL = [
  ["Complete Blood Count", "صورة الدم", 15, 69, 15], ["Liver", "الكبد", 9, 41, 10], ["Electrolytes", "الأملاح", 6, 29, 5],
  ["Kidney", "الكلى", 11, 19, 6], ["Diabetes", "السكر", 4, 23, 6], ["Lipids", "الدهون", 2, 22, 8], ["Iron", "الحديد", 8, 13, 6],
  ["Inflammation", "الالتهاب", 0, 15, 7], ["Thyroid", "الغدة الدرقية", 2, 12, 7], ["Vitamins", "الفيتامينات", 2, 9, 1],
];
// What happened to each of the 382 values after cleaning + OCR.
const OUTCOMES = [
  ["Read exactly", "اتقرت صح", 366, "bg-normal"],
  ["Lost decimal point (9.7 → 97)", "العلامة العشرية ضاعت (9.7 → 97)", 4, "bg-edge"],
  ["Other wrong reading", "قراءة غلط تانية", 6, "bg-abnormal"],
  ["Missed", "ماتلقتش", 6, "bg-muted"],
];
// Average OCR confidence: correct vs wrong readings (why we ask below 70).
const CONFIDENCE = { exact: 79.4, wrong: 68.3, threshold: 70 };
// Low / normal / high: true label (rows) vs the app's label (columns), values read with a label.
const AGREEMENT = { rows: [["low", 51, 5, 1], ["normal", 2, 241, 5], ["high", 1, 0, 70]] };
// How many tests each of the 30 reports has (notebook 2, section 3).
const TESTS_PER_REPORT = [["5–8", 9], ["9–12", 5], ["13–16", 9], ["17–20", 4], ["21–23", 3]];
// Value ÷ upper normal limit per group: min, 25%, median, 75%, max (1.0 = at the limit).
const POSITION = [
  ["Complete Blood Count", "صورة الدم", 0.24, 0.75, 0.86, 0.97, 1.38], ["Liver", "الكبد", 0, 0.28, 0.72, 0.95, 1.38],
  ["Electrolytes", "الأملاح", 0.65, 0.83, 0.9, 0.97, 1.35], ["Kidney", "الكلى", 0.27, 0.46, 0.58, 0.75, 1.39],
  ["Diabetes", "السكر", 0.39, 0.74, 0.84, 0.93, 1.3], ["Lipids", "الدهون", 0.71, 0.82, 0.91, 1.08, 1.36],
  ["Iron", "الحديد", 0.02, 0.41, 0.63, 0.97, 1.3], ["Inflammation", "الالتهاب", 0, 0.79, 0.88, 1.17, 1.83],
  ["Thyroid", "الغدة الدرقية", 0.08, 0.57, 0.9, 1.05, 1.39], ["Vitamins", "الفيتامينات", 0.16, 0.44, 0.67, 0.78, 1.09],
];
// Exact-read rate of the 12 hardest tests (the other 30 tests are read 100% exactly).
const HARDEST = [
  ["MCHC", 78], ["Serum iron", 78], ["AST", 80], ["CRP", 82], ["Vitamin B12", 83], ["Free T4", 86],
  ["HDL", 88], ["Total bilirubin", 90], ["ALP", 90], ["Calcium", 90], ["Sodium", 90], ["Random glucose", 91],
];
// Correlation between blood count tests (true values, the 9 reports that have a blood count).
const CORR_TESTS = ["Hb", "Hct", "RBC", "MCV", "WBC", "PLT"];
const CORR = [
  [1, -0.3, 0.6, -0.2, -0.5, -0.3], [-0.3, 1, -0.6, 0.6, -0.2, -0.1], [0.6, -0.6, 1, -0.8, -0.3, 0.1],
  [-0.2, 0.6, -0.8, 1, -0.2, 0], [-0.5, -0.2, -0.3, -0.2, 1, -0.1], [-0.3, -0.1, 0.1, 0, -0.1, 1],
];
const REPO = "https://github.com/rWAnabdelsalam/Advanced-Multimedia-Project-2026/blob/main/python/analysis/";
const NB1 = ["Notebook 1 · Data engineering (Ramez)", "نوتبوك 1 · هندسة البيانات (رامز)", "01_data_engineering.ipynb"];
const NB2 = ["Notebook 2 · Data analysis (Darine)", "نوتبوك 2 · تحليل البيانات (دارين)", "02_ocr_analysis.ipynb"];
// ----------------------------------------------------------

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

// A chart card: title, the chart, and one sentence saying what it means.
function Chart({ title, takeaway, source, children }) {
  const { t } = useLang();
  return (
    <Card>
      {source && (
        <a href={REPO + source[2]} target="_blank" rel="noreferrer"
          className="mb-2 inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary hover:underline">
          {t("From", "من")} {t(source[0], source[1])}
        </a>
      )}
      <h3 className="font-display font-semibold">{title}</h3>
      <div className="mt-4">{children}</div>
      <p className="mt-4 border-t border-line pt-3 text-sm text-muted">{takeaway}</p>
    </Card>
  );
}

// One horizontal bar row. Built from divs so it flips correctly in Arabic (RTL).
function Bar({ label, value, max = 100, suffix = "%", color = "bg-primary", note }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="font-display font-semibold tabular-nums">{value}{suffix}{note}</span>
      </div>
      <div className="mt-1 h-3 rounded-full bg-line/70" role="img" aria-label={`${label}: ${value}${suffix}`}>
        <div className={`h-3 rounded-full ${color}`} style={{ width: `${(100 * value) / max}%` }} />
      </div>
    </div>
  );
}

const Legend = ({ items }) => (
  <div className="flex flex-wrap gap-4 text-xs text-muted">
    {items.map(([label, color]) => (
      <span key={label} className="inline-flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${color}`} />{label}</span>
    ))}
  </div>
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
    [Camera, t("Photo", "صورة"), t("Phone camera or file", "كاميرا الموبايل أو ملف"), t("Image input", "مدخل صورة")],
    [Wand2, t("Clean", "تنضيف"), "OpenCV.js", t("Computer vision", "رؤية بالكمبيوتر")],
    [ScanText, t("Read", "قراية"), t("Tesseract.js (LSTM)", "Tesseract.js (LSTM)"), t("Text recognition", "التعرف على النص")],
    [ListChecks, t("Find & rate", "نلاقي ونقيّم"), t("Regex + fuzzy matching + rules", "Regex + مطابقة تقريبية + قواعد"), t("Language processing", "معالجة اللغة")],
    [Languages, t("Explain", "نشرح"), t("Cards, range bars, charts", "كروت، شرايط، رسوم"), t("Interactive UI", "واجهة تفاعلية")],
    [Volume2, t("Listen", "اسمع"), "Gemini 2.5 Flash TTS", t("Audio output", "مخرج صوتي")],
    [Database, t("Save", "احفظ"), "Neon Postgres", t("Trends over time", "التغيير مع الوقت")],
  ];

  const tools = [
    [t("Computer vision", "رؤية بالكمبيوتر"), "OpenCV / OpenCV.js 4.10", t("Grayscale, median + bilateral denoise, adaptive threshold, deskew, speck removal, blur and brightness checks", "رمادي، إزالة نمش (median + bilateral)، threshold متكيّف، تعديل الميل، شيل النقط، فحص الوضوح والإضاءة")],
    [t("Text recognition (OCR)", "التعرف على النص"), "Tesseract 5 / Tesseract.js 7", t("An LSTM neural network reads each text line and gives a confidence score", "شبكة عصبية LSTM بتقرا كل سطر وتدي درجة ثقة")],
    [t("Language processing", "معالجة اللغة"), t("Regular expressions + difflib", "Regex + difflib"), t("Fuzzy name matching maps 163 printed names to 42 tests; regex pulls the number, unit and range", "المطابقة التقريبية بتربط 163 اسم مطبوع بـ 42 تحليل، والـ regex بيطلّع الرقم والوحدة والمعدل")],
    [t("Medical rules", "قواعد طبية"), t("Written if/else rules", "قواعد if/else مكتوبة"), t("Ranges by sex from published guidelines. Traceable, no AI guessing.", "معدلات حسب النوع من مراجع منشورة. واضحة ومفيش تخمين ذكاء اصطناعي.")],
    [t("Voice", "الصوت"), "Google Gemini 2.5 Flash TTS", t("Turns the summary script into Egyptian Arabic speech", "بيحوّل نص الملخص لصوت بالمصري")],
    [t("Data analysis", "تحليل البيانات"), "Python, pandas, NumPy, matplotlib, seaborn, Jupyter", t("Data engineering and evaluation notebooks", "نوتبوكات هندسة البيانات والتقييم")],
    [t("Web app", "الموقع"), "React, Vite, Tailwind, Cloudflare Pages", t("Runs on any phone browser, Arabic right-to-left", "بيشتغل على أي متصفح موبايل، والعربي من اليمين للشمال")],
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
            {[["problem", t("The problem", "المشكلة")], ["how", t("How it works", "بيشتغل إزاي")], ["data", t("Our data", "البيانات")], ["analysis", t("Graphs & results", "الرسوم والنتايج")], ["actions", t("What it helps you do", "بيساعدك في إيه")]].map(([id, label]) => (
              <a key={id} href={`#${id}`} className="rounded-full border border-line bg-surface px-3 py-1 text-ink/80 hover:border-primary hover:text-primary">{label}</a>
            ))}
          </nav>
          <p className="text-xs text-muted">{t("Free. No account needed. Your photo never leaves your phone.", "مجاني. من غير حساب. صورتك مش بتخرج من موبايلك.")}</p>
        </div>
      </section>

      {/* 1. PROBLEM & AUDIENCE */}
      <Section id="problem" eyebrow={t("1 · The problem & who it is for", "1 · المشكلة ومعمول لمين")}
        title={t("Lab reports are hard to read on your own", "تقارير التحاليل صعب تتقري لوحدك")}
        intro={t("We collected how Egyptian labs actually print their reports. The same test appears under many names, and the normal range often depends on who you are.",
          "جمعنا الطريقة اللي المعامل المصرية بتطبع بيها التقارير. نفس التحليل بيتكتب بأسامي كتير، والمعدل الطبيعي ساعات بيعتمد إنت مين.")}>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["163", t("printed names for just 42 tests", "اسم مطبوع لـ 42 تحليل بس")],
            ["8 / 42", t("tests have different normal ranges for men and women", "تحاليل ليها معدل مختلف للرجالة والستات")],
            ["24", t("Egyptian labs in the dataset, each with its own layout", "معمل مصري في البيانات، كل واحد بشكل مختلف")],
          ].map(([n, label]) => (
            <Card key={label}><p dir="ltr" className="font-display text-3xl font-semibold text-primary rtl:text-right">{n}</p><p className="mt-1 text-sm text-muted">{label}</p></Card>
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

      {/* 2. TOOLS & ARCHITECTURE */}
      <Section id="how" eyebrow={t("2 · Tools & how it works", "2 · الأدوات وبيشتغل إزاي")}
        title={t("From a phone photo to a clear explanation", "من صورة موبايل لشرح واضح")}
        intro={t("Image, text, sound and an interactive screen work together. Each step hands its output to the next.",
          "الصورة والنص والصوت والشاشة التفاعلية بيشتغلوا مع بعض. كل خطوة بتسلّم نتيجتها للي بعدها.")}>
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {flow.map(([Icon, title, tool, kind], i) => (
            <li key={title} className="relative rounded-2xl border border-line bg-surface p-3 text-center">
              <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-primary text-white"><Icon size={18} aria-hidden /></span>
              <p className="mt-2 font-semibold">{i + 1}. {title}</p>
              <p className="mt-1 text-xs text-ink/80">{tool}</p>
              <p className="mt-1 text-[11px] uppercase tracking-wide text-primary">{kind}</p>
            </li>
          ))}
        </ol>
        <p className="text-sm text-muted">
          {t("Steps 1 to 5 run inside your browser. Only step 6 (if you press Listen) and step 7 (if you choose to save) use our server.",
            "الخطوات من 1 لـ 5 بتحصل جوه المتصفح. خطوة 6 بس (لو دوست اسمع) وخطوة 7 (لو اخترت تحفظ) بيستخدموا السيرفر.")}
        </p>
        <h3 className="pt-2 font-display text-lg font-semibold">{t("Tools and models we used", "الأدوات والنماذج اللي استخدمناها")}</h3>
        <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {tools.map(([area, name, what]) => (
            <div key={area} className="grid gap-1 p-4 sm:grid-cols-[11rem_1fr]">
              <p className="text-sm font-semibold text-primary">{area}</p>
              <div><p className="font-medium">{name}</p><p className="text-sm text-muted">{what}</p></div>
            </div>
          ))}
        </div>
      </Section>

      {/* 3. DATA COLLECTION */}
      <Section id="data" eyebrow={t("3 · Data collection", "3 · جمع البيانات")}
        title={t("Where the data comes from", "البيانات جاية منين")}>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["260", t("real lab reports from 24 Egyptian labs", "تقرير حقيقي من 24 معمل مصري"), t("Public dataset (Mendeley Data, 2022, CC BY 4.0). Used to learn how reports are printed.", "بيانات عامة (Mendeley Data، 2022، CC BY 4.0). استخدمناها نعرف التقارير بتتطبع إزاي.")],
            ["30", t("synthetic reports, 382 values", "تقرير تجريبي، 382 قيمة"), t("Made by our Python generator with phone-photo effects. We know every true value, so we can measure accuracy.", "عملناهم بسكريبت بايثون بتأثيرات تصوير الموبايل. عارفين كل قيمة صح، فنقدر نقيس الدقة.")],
            ["42", t("tests in our knowledge base", "تحليل في قاعدة المعرفة"), t("Names, units and ranges from MedlinePlus, Mayo Clinic Labs, ADA, NCEP ATP III and the Endocrine Society.", "الأسامي والوحدات والمعدلات من MedlinePlus و Mayo Clinic Labs و ADA و NCEP ATP III و Endocrine Society.")],
          ].map(([n, label, text]) => (
            <Card key={label}><p className="font-display text-3xl font-semibold text-primary">{n}</p><p className="font-medium">{label}</p><p className="mt-2 text-sm text-muted">{text}</p></Card>
          ))}
        </div>
        <Chart source={NB1} title={t("Printed names we found for each test group", "الأسامي المطبوعة اللي لقيناها لكل مجموعة تحاليل")}
          takeaway={t("This is why we match names approximately instead of looking for one exact spelling.", "عشان كده بنطابق الأسامي بشكل تقريبي بدل ما ندوّر على كتابة واحدة بالظبط.")}>
          <div className="space-y-2.5">
            {NAMES_PER_PANEL.map(([en, ar, names, tests]) => (
              <Bar key={en} label={`${t(en, ar)} · ${tests} ${t("tests", "تحاليل")}`} value={names} max={45} suffix={` ${t("names", "اسم")}`} />
            ))}
          </div>
        </Chart>
        <div className="grid gap-4 lg:grid-cols-2">
          <Chart source={NB2} title={t("Test values we collected, per test group", "قيم التحاليل اللي جمعناها، لكل مجموعة")}
            takeaway={t("382 values on 30 reports (5 to 23 tests per report). Blood count is the most common, like in real labs.", "382 قيمة على 30 تقرير (من 5 لـ 23 تحليل في التقرير). صورة الدم الأكتر، زي المعامل الحقيقية.")}>
            <div className="space-y-2.5">
              {VALUES_PER_PANEL.map(([en, ar, n]) => <Bar key={en} label={t(en, ar)} value={n} max={100} suffix="" />)}
            </div>
          </Chart>
          <Chart source={NB2} title={t("Low, normal and high results in our data", "النتايج الواطية والطبيعية والعالية في بياناتنا")}
            takeaway={t("66% normal, 15% low, 19% high: enough abnormal results to test every warning the app gives.", "66% طبيعي، 15% واطي، 19% عالي: نتايج غير طبيعية كفاية نجرّب بيها كل تنبيه في التطبيق.")}>
            <Legend items={[[t("Low", "واطي"), "bg-abnormal"], [t("Normal", "طبيعي"), "bg-normal"], [t("High", "عالي"), "bg-edge"]]} />
            <div className="mt-3 space-y-2">
              {STATUS_PER_PANEL.map(([en, ar, lo, no, hi]) => {
                const n = lo + no + hi;
                return (
                  <div key={en}>
                    <p className="text-sm">{t(en, ar)}</p>
                    <div className="mt-0.5 flex h-3 overflow-hidden rounded-full" role="img" aria-label={`${t(en, ar)}: ${lo} / ${no} / ${hi}`}>
                      <div className="bg-abnormal" style={{ width: `${(100 * lo) / n}%` }} />
                      <div className="bg-normal" style={{ width: `${(100 * no) / n}%` }} />
                      <div className="bg-edge" style={{ width: `${(100 * hi) / n}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Chart>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Chart source={NB2} title={t("How many tests each report has", "كل تقرير فيه كام تحليل")}
            takeaway={t("Reports range from a short check (5 tests) to a full panel (23), so the app must handle both.", "التقارير من فحص قصير (5 تحاليل) لتقرير كامل (23)، فالتطبيق لازم يتعامل مع الاتنين.")}>
            <div dir="ltr" className="flex h-44 items-end gap-3 border-b border-line pb-0">
              {TESTS_PER_REPORT.map(([bin, n]) => (
                <div key={bin} className="flex flex-1 flex-col items-center justify-end gap-1">
                  <span className="font-display text-sm font-semibold tabular-nums">{n}</span>
                  <div className="w-full rounded-t-md bg-primary" style={{ height: `${(n / 9) * 120}px` }} />
                </div>
              ))}
            </div>
            <div dir="ltr" className="mt-1 flex gap-3 text-center text-xs text-muted">
              {TESTS_PER_REPORT.map(([bin]) => <span key={bin} className="flex-1">{bin}</span>)}
            </div>
            <p className="mt-1 text-center text-xs text-muted">{t("tests per report → number of reports", "تحاليل في التقرير ← عدد التقارير")}</p>
          </Chart>
          <Chart source={NB2} title={t("Where values sit compared with their upper normal limit", "القيم فين بالنسبة للحد الأعلى الطبيعي")}
            takeaway={t("1.0 is the upper limit. Every group has values above it, and kidney, iron and vitamins lean towards low values.", "1.0 هو الحد الأعلى. كل مجموعة فيها قيم فوقه، والكلى والحديد والفيتامينات مايلين للقيم الواطية.")}>
            <div dir="ltr" className="space-y-2">
              {POSITION.map(([en, ar, mn, q1, med, q3, mx]) => {
                const x = (v) => `${(v / 2) * 100}%`;
                return (
                  <div key={en} className="grid grid-cols-[6.5rem_1fr] items-center gap-2">
                    <span className="truncate text-xs" dir="auto">{t(en, ar)}</span>
                    <div className="relative h-4">
                      <div className="absolute top-1/2 h-px bg-ink/40" style={{ left: x(mn), width: `${((mx - mn) / 2) * 100}%` }} />
                      <div className="absolute top-0 h-4 rounded-sm bg-primary/30 ring-1 ring-primary" style={{ left: x(q1), width: `${((q3 - q1) / 2) * 100}%` }} />
                      <div className="absolute top-0 h-4 w-0.5 bg-ink" style={{ left: x(med) }} />
                      <div className="absolute -top-1 h-6 border-l-2 border-dashed border-abnormal" style={{ left: x(1) }} />
                    </div>
                  </div>
                );
              })}
              <div className="grid grid-cols-[6.5rem_1fr] gap-2 text-xs text-muted">
                <span />
                <div className="relative h-4">{[0, 0.5, 1, 1.5, 2].map((v) => <span key={v} className="absolute -translate-x-1/2" style={{ left: `${v * 50}%` }}>{v}</span>)}</div>
              </div>
            </div>
          </Chart>
        </div>
        <Chart source={NB2} title={t("Correlation between blood count tests", "الارتباط بين تحاليل صورة الدم")}
          takeaway={t("Our synthetic values were drawn independently and only 9 reports have a blood count, so these correlations are mostly chance. In real blood, Hb, Hct and RBC rise together. A limit of our data.", "القيم التجريبية اتعملت كل واحدة لوحدها، و 9 تقارير بس فيها صورة دم، فالارتباط ده أغلبه صدفة. في الدم الحقيقي Hb و Hct و RBC بيطلعوا مع بعض. ده حد من حدود بياناتنا.")}>
          <div dir="ltr" className="mx-auto grid max-w-md grid-cols-7 gap-1 text-center text-xs">
            <span />
            {CORR_TESTS.map((h) => <span key={h} className="pb-1 font-semibold text-muted">{h}</span>)}
            {CORR.map((row, i) => [
              <span key={"r" + i} className="flex items-center justify-end pe-1 font-semibold text-muted">{CORR_TESTS[i]}</span>,
              ...row.map((v, j) => (
                <span key={i + "-" + j} className="rounded py-2 font-display tabular-nums"
                  style={{ background: v >= 0 ? `rgba(15,118,110,${Math.abs(v) * 0.85})` : `rgba(209,73,91,${Math.abs(v) * 0.85})`, color: Math.abs(v) > 0.5 ? "white" : "#16202A" }}>
                  {v.toFixed(1)}
                </span>
              )),
            ])}
          </div>
          <div className="mt-3"><Legend items={[[t("Move together (+)", "بيتحركوا مع بعض (+)"), "bg-primary"], [t("Move opposite (−)", "عكس بعض (−)"), "bg-abnormal"]]} /></div>
        </Chart>
        <Card>
          <h3 className="flex items-center gap-2 font-display font-semibold"><ShieldCheck size={18} className="text-primary" aria-hidden /> {t("How we collect it, keep it safe and check its quality", "بنجمعها إزاي، ونحميها إزاي، ونتأكد من جودتها إزاي")}</h3>
          <ul className="mt-3 list-disc space-y-1.5 ps-5 text-sm text-ink/90">
            <li>{t("Your input comes from the phone camera or a file, through the browser.", "المدخل بتاعك من كاميرا الموبايل أو ملف، عن طريق المتصفح.")}</li>
            <li>{t("Your photo is processed on your device and never uploaded or stored.", "صورتك بتتعالج على جهازك وعمرها ما بتترفع ولا بتتحفظ.")}</li>
            <li>{t("Real reports contain patient names, so we never publish or show them.", "التقارير الحقيقية فيها أسامي مرضى، فعمرنا ما بننشرها ولا بنعرضها.")}</li>
            <li>{t("Saving is optional and needs an account. You can delete everything at any time.", "الحفظ اختياري ومحتاج حساب. تقدر تمسح كل حاجة في أي وقت.")}</li>
            <li>{t("Blurry, dark or tiny photos are rejected with tips to retake them.", "الصور المهزوزة أو الضلمة أو الصغيرة بنرفضها ونقولك تصوّر إزاي.")}</li>
            <li>{t("Readings below 70% confidence are shown to you to check before they are rated.", "القراءات اللي ثقتها أقل من 70% بنوريهالك تتأكد منها قبل ما نقيّمها.")}</li>
            <li>{t("Honest limit: the normal ranges are from published sources but have not yet been reviewed by a doctor.", "بصراحة: المعدلات من مراجع منشورة بس لسه ماراجعهاش دكتور.")}</li>
          </ul>
        </Card>
      </Section>

      {/* 4. DATA ANALYSIS */}
      <Section id="analysis" eyebrow={t("4 · Data analysis", "4 · تحليل البيانات")}
        title={t("Graphs: how well it reads", "رسوم بيانية: بيقرا صح قد إيه")}
        intro={t("From our analysis notebooks: we ran the reader on the 30 reports and compared every value with the truth.",
          "من نوتبوكات التحليل بتاعتنا: شغّلنا القارئ على الـ 30 تقرير وقارنا كل قيمة بالقيمة الصح.")}>
        <div className="grid gap-4 lg:grid-cols-2">
          <Chart source={NB2} title={t("Cleaning the image is what makes reading possible", "تنضيف الصورة هو اللي بيخلّي القراية ممكنة")}
            takeaway={t("Without OpenCV cleaning, Tesseract found only about a third of the values.", "من غير تنضيف OpenCV، Tesseract لقى حوالي تلت القيم بس.")}>
            <div className="space-y-4">
              {[["found", t("Values found", "قيم اتلقت")], ["exact", t("Read exactly", "اتقرت صح بالظبط")]].map(([k, label]) => (
                <div key={k} className="space-y-1.5">
                  <p className="text-sm font-medium">{label}</p>
                  <Bar label={t("Without cleaning", "من غير تنضيف")} value={PREPROCESS.without[k]} color="bg-muted" />
                  <Bar label={t("With cleaning", "بالتنضيف")} value={PREPROCESS.with[k]} />
                </div>
              ))}
            </div>
          </Chart>
          <Chart source={NB2} title={t("What happened to each of the 382 values", "حصل إيه لكل قيمة من الـ 382")}
            takeaway={t("Almost every value is read exactly. The few errors are mostly a wrong digit or a lost decimal point.", "تقريبًا كل القيم اتقرت صح. الغلط القليل أغلبه رقم غلط أو علامة عشرية ضايعة.")}>
            <div className="flex h-8 overflow-hidden rounded-full" role="img"
              aria-label={OUTCOMES.map(([en, ar, n]) => `${t(en, ar)} ${n}`).join(", ")}>
              {OUTCOMES.map(([en, , n, color]) => <div key={en} className={color} style={{ width: `${(100 * n) / 382}%` }} />)}
            </div>
            <ul className="mt-3 space-y-1 text-sm">
              {OUTCOMES.map(([en, ar, n, color]) => (
                <li key={en} className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-sm ${color}`} />{t(en, ar)}</span>
                  <span className="font-display font-semibold tabular-nums">{n} <span className="font-normal text-muted">({((100 * n) / 382).toFixed(1)}%)</span></span>
                </li>
              ))}
            </ul>
          </Chart>
          <Chart source={NB2} title={t("Why we ask you to check some numbers", "ليه بنطلب منك تتأكد من بعض الأرقام")}
            takeaway={t("Wrong readings come with lower confidence, so below 70% we ask you before rating.", "القراءات الغلط ثقتها أقل، فتحت 70% بنسألك قبل ما نقيّم.")}>
            <div className="space-y-3">
              <Bar label={t("Average confidence, correct readings", "متوسط الثقة، قراءات صح")} value={CONFIDENCE.exact} color="bg-normal" />
              <Bar label={t("Average confidence, wrong readings", "متوسط الثقة، قراءات غلط")} value={CONFIDENCE.wrong} color="bg-abnormal" />
              <div className="relative h-5 text-xs text-muted">
                <span className="absolute top-0 h-full border-s-2 border-dashed border-ink/50 ps-1" style={{ insetInlineStart: `${CONFIDENCE.threshold}%` }}>
                  {t("check line 70%", "خط التأكيد 70%")}
                </span>
              </div>
            </div>
          </Chart>
          <Chart source={NB2} title={t("The 12 hardest tests to read", "أصعب 12 تحليل في القراية")}
            takeaway={t("The other 30 tests were read 100% exactly. The hardest ones have long names or small decimals.", "الـ 30 تحليل التانيين اتقروا صح 100%. الأصعب أساميهم طويلة أو فيهم كسور صغيرة.")}>
            <div className="space-y-2">
              {HARDEST.map(([name, v]) => <Bar key={name} label={name} value={v} color={v < 90 ? "bg-edge" : "bg-primary"} />)}
            </div>
          </Chart>
          <Chart source={NB2} title={t("Does the app give the right low / normal / high?", "التطبيق بيقول واطي / طبيعي / عالي صح؟")}
            takeaway={t("The diagonal is where the app agrees with the truth: 362 of 381 values (95%).", "القطر هو اللي التطبيق متفق فيه مع الحقيقة: 362 من 381 قيمة (95%).")}>
            <div className="grid grid-cols-[auto_repeat(3,1fr)] gap-1 text-center text-sm">
              <span />
              {[t("App: low", "التطبيق: واطي"), t("App: normal", "التطبيق: طبيعي"), t("App: high", "التطبيق: عالي")].map((h) => <span key={h} className="pb-1 text-xs text-muted">{h}</span>)}
              {AGREEMENT.rows.map(([row, ...cells]) => [
                <span key={row} className="flex items-center pe-2 text-xs text-muted">{t(`True: ${row}`, `الحقيقة: ${{ low: "واطي", normal: "طبيعي", high: "عالي" }[row]}`)}</span>,
                ...cells.map((n, i) => {
                  const diag = ["low", "normal", "high"][i] === row;
                  return <span key={row + i} className={`rounded-lg py-3 font-display font-semibold tabular-nums ${diag ? "bg-primary text-white" : n ? "bg-abnormal/15 text-abnormal" : "bg-line/60 text-muted"}`}>{n}</span>;
                }),
              ])}
            </div>
          </Chart>
        </div>
      </Section>

      {/* 5. VISUALIZATION FOR THE USER */}
      <Section id="visuals" eyebrow={t("5 · Data visualization for you", "5 · عرض النتايج ليك")}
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

      {/* 6. ACTIONABLE OUTCOMES */}
      <Section id="actions" eyebrow={t("6 · Actions", "6 · الخطوات الجاية")}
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

      {/* CLOSING CTA */}
      <section className="rounded-3xl bg-primary px-5 py-10 text-center text-white sm:px-10">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">{t("Try it with your own report", "جرّبه على تقريرك")}</h2>
        <p className="mx-auto mt-2 max-w-md text-white/80">{t("Or use our sample report if you don't have one with you.", "أو استخدم التقرير التجريبي لو مامعاكش واحد.")}</p>
        <button onClick={onStart} className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-lg font-semibold text-primary hover:bg-white/90">
          {t("Analyze my report", "حلّل تقريري")} <ArrowRight size={18} className="rtl:rotate-180" aria-hidden />
        </button>
        <p className="mx-auto mt-6 max-w-lg text-xs text-white/70">
          {t("Lab Fahmi explains, it does not diagnose. A student project for Advanced Multimedia, not a medical device.",
            "لاب فاهمي بيشرح، مش بيشخّص. مشروع طلبة لمادة Advanced Multimedia، مش جهاز طبي.")}
        </p>
      </section>
    </div>
  );
}
