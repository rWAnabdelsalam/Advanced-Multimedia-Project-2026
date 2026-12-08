"""Find which marker a text line is about, using the name variations ('aliases') in markers.json.

OCR often confuses similar-looking characters (0/O, 1/l/i, 8/S), so before comparing names
we 'squash' both sides: lower-case, drop spaces and dots, and map look-alike characters together.
"""
import re
from difflib import SequenceMatcher

from loaders import MARKERS

LOOK_ALIKE = {"0": "o", "1": "l", "i": "l", "|": "l", "8": "s", "5": "s"}


def squash(text):
    """Input: text. Output: lower-case letters/digits only, with look-alikes merged.
    Example: 'S.G.O.T' and '8.G.0.T' both become 'sgot'."""
    out = ""
    for ch in text.lower():
        ch = LOOK_ALIKE.get(ch, ch)
        if ch.isalnum():
            out += ch
    return out


# (squashed alias, marker id), longest first so "HDL Cholesterol" wins over "HDL".
ALIASES = sorted(((squash(a), key) for key, m in MARKERS.items() for a in m["aliases"]),
                 key=lambda pair: -len(pair[0]))


def match_start(line, target):
    """Input: line and a squashed alias. Output: the rest of the line after the name, or None.
    We walk the line character by character until the squashed text equals the alias."""
    for i in range(len(line)):
        built = squash(line[: i + 1])
        if len(built) >= len(target):
            next_char = line[i + 1: i + 2]  # must end the name: not a letter, digit or '/' (mg/dL)
            if built == target and not next_char.isalnum() and next_char != "/":
                return line[i + 1:]
            return None
    return None


def match_marker(line):
    """Input: one OCR line. Output: (marker id, rest of the line) or (None, None).
    The name must be at the START of the line; this stops 'mg' in 'mg/dL' being read as Magnesium.
    If the line starts with one stray character ('| Hb', 'i Fasting'), we also try without it."""
    clean = re.sub(r"^[^A-Za-z0-9]+", "", line)
    tries = [clean]
    first, _, after = clean.partition(" ")
    if len(first) == 1 and after:
        tries.append(after)
    for text in tries:
        for alias, key in ALIASES:
            rest = match_start(text, alias)
            if rest is not None:
                return key, rest
    return close_match(clean)


def close_match(line):
    """Fallback for garbled names ('Hacmeglobin', 'Rel Call Count'). Input: one OCR line.
    Output: (marker id, rest) if the words before the first number are at least 80% similar
    to a known name (difflib, Python's built-in text comparison), else (None, None)."""
    head = re.split(r"[\d(]", line, maxsplit=1)[0]  # the name ends at the first number or "("
    name = squash(head)
    best_key, best_score = None, 0.0
    for alias, key in ALIASES:
        if len(alias) < 5:  # short names (K, Hb, ALT) must match exactly: too easy to confuse
            continue
        score = max(SequenceMatcher(None, name, alias).ratio(),
                    SequenceMatcher(None, name[:len(alias)], alias).ratio())  # ignore extra '(PCV)'
        if score > best_score:
            best_key, best_score = key, score
    return (best_key, line[len(head):]) if best_score >= 0.8 else (None, None)
