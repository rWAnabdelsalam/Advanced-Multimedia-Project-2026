"""Turn OCR text lines into marker results: test name -> number, using regular expressions."""
import re

from loaders import MARKERS
from names import match_marker
from units import read_unit

# A number like 13.5, 7,2 or 250,000 with an optional < or >.
# It must not be glued to other characters, and "1st" (as in "ESR 1st hour") is not a value.
NUMBER = re.compile(r"([<>]?)\s*(?<![\w.])(\d+(?:[.,]\d+)*)(?![\d.,]*\d|st\b|nd\b|rd\b|th\b)")

# An unknown test: a name made of letters, then a number. Used to list tests we do not know yet.
UNKNOWN = re.compile(r"^([A-Za-z][A-Za-z .()/-]{2,40}?)\s*:?\s+([<>]?\d+(?:[.,]\d+)?)(?!\S)")
NOT_A_TEST = {"age", "date", "patient", "name", "sex", "gender", "tel", "phone", "page",
              "id", "no", "year", "years", "lab", "laboratory", "dr", "street", "branch"}


def to_float(text):
    """Input: number text. Output: float. '250,000' is thousands; '7,2' is a decimal comma."""
    if re.fullmatch(r"\d{1,3}(,\d{3})+", text):
        return float(text.replace(",", ""))
    return float(text.replace(",", "."))


def parse_unknown(line):
    """Input: a line with no known marker. Output: {'name', 'value'} if it looks like a test, else None."""
    found = UNKNOWN.match(line.strip())
    if not found or set(re.findall(r"[a-z]+", found.group(1).lower())) & NOT_A_TEST:
        return None
    return {"marker": None, "name": found.group(1).strip(), "value": to_float(found.group(2).lstrip("<>"))}


def parse_line(line):
    """Input: one OCR line. Output: a result dict, or None if the line has no test value."""
    key, rest = match_marker(line)
    if key is None:
        return parse_unknown(line)
    found = NUMBER.search(rest)
    if not found:
        return None
    before = rest[:found.start()]
    if before.count("(") > before.count(")"):  # inside an open "(": the range, not the result
        return None
    value, marker = to_float(found.group(2)), MARKERS[key]
    if marker.get("count_scale") and value >= 1000:  # platelets printed as 250,000/uL -> 250 x10^3/uL
        value = value / marker["count_scale"]
    fixed = False
    # OCR often loses the tiny decimal point (13.2 -> 132). If the value is impossible for a
    # human ('max' in markers.json) but /10 is possible, put the point back and flag it.
    if "." not in found.group(2) and marker.get("max") and value > marker["max"] >= value / 10:
        value, fixed = value / 10, True
    return {"marker": key, "panel": marker["panel"], "value": value, "decimal_fixed": fixed,
            "qualifier": found.group(1), "unit": marker["unit"], "line": line,
            "unit_read": read_unit(rest[found.end():])}


def detect_sex(text):
    """Input: all OCR text. Output: 'male', 'female' or None, read from 'Sex:' or 'Gender:'."""
    found = re.search(r"\b(sex|gender)\s*[:\-]?\s*(male|female|m|f)\b", text.lower())
    if not found:
        return None
    return "female" if found.group(2).startswith("f") else "male"


def parse_report(lines):
    """Input: all OCR lines. Output: (known results, unknown tests). Each known marker is kept once."""
    known, unknown, seen = [], [], set()
    for line in lines:
        result = parse_line(line)
        if result is None:
            continue
        if result["marker"] is None:
            unknown.append(result)
        elif result["marker"] not in seen:
            seen.add(result["marker"])
            known.append(result)
    return known, unknown
