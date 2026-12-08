// JavaScript version of python/backend/speech_text.py.
// Turn on-screen Arabic text into text that is safe to SPEAK (display is untouched).
// Order: units -> English abbreviations -> < and > -> numbers -> tidy punctuation.
// Numbers are spelled digit-exact: 12.5 -> "اتناشر فاصلة خمسة", never rounded.
import { LEXICON } from "./loaders.js";

const ONES = ["صفر", "واحد", "اتنين", "تلاتة", "أربعة", "خمسة", "ستة", "سبعة", "تمانية", "تسعة",
  "عشرة", "حداشر", "اتناشر", "تلاتاشر", "أربعتاشر", "خمستاشر", "ستاشر", "سبعتاشر", "تمنتاشر", "تسعتاشر"];
const TENS = ["", "", "عشرين", "تلاتين", "أربعين", "خمسين", "ستين", "سبعين", "تمانين", "تسعين"];
const HUNDREDS = ["", "مية", "ميتين", "تلتمية", "ربعمية", "خمسمية", "ستمية", "سبعمية", "تمنمية", "تسعمية"];
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Input: 0-999. Output: Egyptian Arabic words, e.g. 229 -> 'ميتين وتسعة وعشرين'.
export function below1000(n) {
  const hundreds = Math.floor(n / 100), rest = n % 100;
  const parts = hundreds ? [HUNDREDS[hundreds]] : [];
  if (rest >= 20) {
    const tens = Math.floor(rest / 10), ones = rest % 10;
    parts.push(ones ? `${ONES[ones]} و${TENS[tens]}` : TENS[tens]);
  } else if (rest || !parts.length) parts.push(ONES[rest]);
  return parts.join(" و");
}

// Input: whole number below one million. Output: Egyptian Arabic words (1500 -> 'ألف وخمسمية').
export function integerWords(n) {
  if (n < 1000) return below1000(n);
  const thousands = Math.floor(n / 1000), rest = n % 1000;
  const head = { 1: "ألف", 2: "ألفين" }[thousands] || `${below1000(thousands)} ${thousands <= 10 ? "آلاف" : "ألف"}`;
  return head + (rest ? ` و${below1000(rest)}` : "");
}

// Input: '12.5' or '0.06'. Output: exact spoken form; decimals read digit by digit.
export function numberWords(text) {
  const [whole, frac] = text.split(".");
  let spoken = integerWords(parseInt(whole, 10));
  if (frac) spoken += " فاصلة " + [...frac].map((d) => ONES[Number(d)]).join(" ");
  return spoken;
}

// Replace each key of `table` (longest first) using a regex built around it.
function replaceAll(text, table, pattern) {
  for (const key of Object.keys(table).sort((a, b) => b.length - a.length))
    text = text.replace(new RegExp(pattern.replace("{}", escape(key)), "g"), () => " " + table[key] + " ");
  return text;
}

// Input: display text (Arabic with numbers, units, English abbreviations). Output: speakable text.
export function toSpeech(text) {
  text = text.replace(/(\d)\s*-\s*(\d)/g, "$1 لحد $2"); // ranges: 13.5 - 17.5
  text = text.replace(/([؀-ۿ])(\d)/g, "$1 $2"); // 'ب12' -> 'ب 12'
  text = replaceAll(text, LEXICON.units, "(?<=\\d)\\s*{}(?![A-Za-z])");
  text = replaceAll(text, LEXICON.terms, "(?<![A-Za-z0-9]){}(?![A-Za-z0-9])");
  text = replaceAll(text, LEXICON.symbols, "{}\\s*(?=\\d)");
  text = text.replace(/\d+(?:\.\d+)?/g, (m) => numberWords(m));
  text = text.replace(/:/g, "،"); // a colon becomes a short spoken pause
  return text.replace(/\s+/g, " ").replaceAll(" ،", "،").replaceAll(" .", ".").trim();
}
