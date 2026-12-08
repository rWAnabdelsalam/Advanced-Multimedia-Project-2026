"""Detect which test panels (CBC, liver, thyroid...) are in a report, using keywords from panels.json."""
import re

from loaders import PANELS


def has_word(text, keyword):
    """Input: lower-case text and a keyword. Output: True if the keyword appears as a whole word.
    'Whole word' matters: 'esr' must not match inside 'pressure'."""
    pattern = r"(?<![a-z0-9])" + re.escape(keyword) + r"(?![a-z0-9])"
    return re.search(pattern, text) is not None


def detect_panels(text):
    """Input: all OCR text of the report. Output: list of panel ids found, e.g. ['cbc', 'liver']."""
    low = text.lower()
    return [pid for pid, panel in PANELS.items()
            if any(has_word(low, kw) for kw in panel["keywords"])]
