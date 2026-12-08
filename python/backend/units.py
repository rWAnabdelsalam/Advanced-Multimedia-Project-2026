"""Read the unit printed next to a result (g/dL, mg/dL, %...) so two reports can be compared safely.

A unit is only used if it is one we know; OCR noise like '9/dl' is ignored, never guessed.
"""
import re

from loaders import MARKERS

# Units we accept besides the ones in markers.json (other labs print these for the same tests).
EXTRA = {"g/l", "umol/l", "mmol/l", "mg/l", "iu/l", "miu/l", "uiu/ml", "10^9/l", "10^12/l", "mg%"}
UNIT = re.compile(r"[a-zA-Zµμ%^*\d.]+(?:/[a-zA-Zµμ]+)+|%|\bf[lL]\b|\bpg\b")


def normalize(unit):
    """Input: a unit text. Output: simple lower-case form: 'x10^3/µL' and '10^3/uL' both -> '10^3/ul'."""
    return re.sub(r"^x|\s|\*", "", unit.lower().replace("µ", "u").replace("μ", "u"))


KNOWN = {normalize(m["unit"]) for m in MARKERS.values()} | EXTRA


def read_unit(after_number):
    """Input: the text that follows the result number on its line. Output: a known unit
    (normalized), or None if there is none or it is not one we know."""
    found = UNIT.search(after_number)
    unit = normalize(found.group(0)) if found else None
    return unit if unit in KNOWN else None


def same_unit(a, b):
    """Input: two normalized units (or None = not printed). Output: False only if both were read
    and they differ. If one is missing we cannot tell, so the test's usual unit is assumed."""
    return a is None or b is None or a == b
