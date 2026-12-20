// Top bar: the Lab Fahmi logo, the navigation links and the English / عربي switch.
import { Languages } from "lucide-react";
import { useLang } from "../i18n.js";

// Input: the current screen, a function to switch screens, the signed-in email (or null) and onSignOut().
export default function Header({ screen, onNavigate, email, onSignOut }) {
  const { lang, setLang, t } = useLang();
  const style = (on) => `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${on ? "bg-primary/10 text-primary" : "text-muted hover:text-ink"}`;
  const link = (name, label) => <button onClick={() => onNavigate(name)} className={style(screen === name)}>{label}</button>;

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur">
      <div className={`mx-auto flex ${screen === "home" ? "max-w-5xl" : "max-w-3xl"} flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6`}>
        <button onClick={() => onNavigate("home")} aria-label={t("Lab Fahmi home", "الصفحة الرئيسية")}>
          <img src={lang === "ar" ? "/logo-ar.svg" : "/logo.svg"} alt={t("Lab Fahmi", "لاب فاهمي")} className="h-10 w-auto" />
        </button>
        <nav className="flex flex-wrap items-center gap-1">
          {link("home", t("Home", "الرئيسية"))}
          {link("upload", t("Analyze", "حلّل تقرير"))}
          {email && link("records", t("My records", "نتايجي"))}
          {link("about", t("About", "عن التطبيق"))}
          {email ? <button onClick={onSignOut} className={style(false)}>{t("Sign out", "اخرج")}</button>
            : link("auth", t("Sign in", "ادخل"))}
          <button onClick={() => setLang(lang === "ar" ? "en" : "ar")} lang={lang === "ar" ? "en" : "ar"}
            className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-sm font-medium hover:border-primary">
            <Languages size={14} aria-hidden /> {lang === "ar" ? "English" : "عربي"}
          </button>
        </nav>
      </div>
    </header>
  );
}
