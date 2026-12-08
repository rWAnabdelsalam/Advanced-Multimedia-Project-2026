"""Turn on-screen Arabic text into text that is safe to SPEAK (speech only, display is untouched).

Order matters: units -> English abbreviations -> < and > -> numbers -> tidy punctuation.
Numbers are spelled digit-exact: 12.5 -> "اتناشر فاصلة خمسة", never rounded or dropped.
"""
import re

from loaders import load

LEXICON = load("speech_lexicon_ar.json")
ONES = ["صفر", "واحد", "اتنين", "تلاتة", "أربعة", "خمسة", "ستة", "سبعة", "تمانية", "تسعة",
        "عشرة", "حداشر", "اتناشر", "تلاتاشر", "أربعتاشر", "خمستاشر", "ستاشر", "سبعتاشر",
        "تمنتاشر", "تسعتاشر"]
TENS = ["", "", "عشرين", "تلاتين", "أربعين", "خمسين", "ستين", "سبعين", "تمانين", "تسعين"]
HUNDREDS = ["", "مية", "ميتين", "تلتمية", "ربعمية", "خمسمية", "ستمية", "سبعمية", "تمنمية", "تسعمية"]
NUMBER = re.compile(r"\d+(?:\.\d+)?")
LATIN_EDGE = r"(?<![A-Za-z0-9]){}(?![A-Za-z0-9])"


def below_1000(n):
    """Input: 0-999. Output: Egyptian Arabic words, e.g. 229 -> 'ميتين تسعة وعشرين'."""
    hundreds, rest = divmod(n, 100)
    parts = [HUNDREDS[hundreds]] if hundreds else []
    if rest >= 20:
        tens, ones = divmod(rest, 10)
        parts.append(f"{ONES[ones]} و{TENS[tens]}" if ones else TENS[tens])
    elif rest or not parts:
        parts.append(ONES[rest])
    return " و".join(parts)  # Egyptian joins with "و": ميتين وتسعة وعشرين


def integer_words(n):
    """Input: whole number below one million. Output: Egyptian Arabic words (1500 -> 'ألف وخمسمية')."""
    if n < 1000:
        return below_1000(n)
    thousands, rest = divmod(n, 1000)
    head = {1: "ألف", 2: "ألفين"}.get(thousands) or f"{below_1000(thousands)} {'آلاف' if thousands <= 10 else 'ألف'}"
    return head + (f" و{below_1000(rest)}" if rest else "")


def number_words(text):
    """Input: '12.5' or '0.06'. Output: exact spoken form; decimals read digit by digit."""
    whole, _, frac = text.partition(".")
    spoken = integer_words(int(whole))
    if frac:
        spoken += " فاصلة " + " ".join(ONES[int(d)] for d in frac)
    return spoken


def replace_all(text, table, pattern):
    """Replace each key of `table` (longest first) using a regex pattern built around it."""
    for key in sorted(table, key=len, reverse=True):
        text = re.sub(pattern.format(re.escape(key)), " " + table[key] + " ", text)
    return text


def to_speech(text):
    """Input: display text (Arabic with numbers, units, English abbreviations). Output: speakable text."""
    text = re.sub(r"(\d)\s*-\s*(\d)", r"\1 لحد \2", text)  # ranges: 13.5 - 17.5
    text = re.sub(r"([؀-ۿ])(\d)", r"\1 \2", text)  # 'ب12' -> 'ب 12'
    text = replace_all(text, LEXICON["units"], r"(?<=\d)\s*{}(?![A-Za-z])")
    text = replace_all(text, LEXICON["terms"], LATIN_EDGE)
    text = replace_all(text, LEXICON["symbols"], r"{}\s*(?=\d)")
    text = NUMBER.sub(lambda m: number_words(m.group()), text)
    text = text.replace(":", "،")  # a colon becomes a short spoken pause
    return re.sub(r"\s+", " ", text).replace(" ،", "،").replace(" .", ".").strip()
