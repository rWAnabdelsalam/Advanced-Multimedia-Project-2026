// Two languages: English and Arabic. Every text on screen is written as t("English", "عربي").
// The choice is remembered in this browser; Arabic also flips the page right-to-left.
import { createContext, useContext } from "react";

export const getLang = () => localStorage.getItem("lablingo_lang") || "en";
export const saveLang = (lang) => localStorage.setItem("lablingo_lang", lang);

// Input: lang. Output: none; sets <html lang dir> so the browser and fonts follow the language.
export function applyLang(lang) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
}

export const LangContext = createContext({ lang: "en", setLang: () => {} });

// Output: { lang, setLang, t } where t(en, ar) picks the text for the current language.
export function useLang() {
  const { lang, setLang } = useContext(LangContext);
  return { lang, setLang, t: (en, ar) => (lang === "ar" ? ar : en) };
}

// For plain .js files (PDF, doctor summary) that are not React components.
export const tr = (en, ar) => (getLang() === "ar" ? ar : en);
