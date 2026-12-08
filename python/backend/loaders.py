"""Load the data files once, so every other file can simply import them.

Why: all marker knowledge lives in JSON files (data), not in Python code.
Adding a new test means adding JSON entries, not writing new code.
"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"


def load(name):
    """Input: a file name inside data/. Output: its JSON content as a Python dict."""
    with open(DATA / name, encoding="utf-8") as f:
        return json.load(f)


MARKERS = load("markers.json")          # marker id -> names, aliases, unit, normal range
PANELS = load("panels.json")            # panel id -> English/Arabic name, keywords
EXPLAIN = load("explanations_ar.json")  # marker id -> Arabic text for low / normal / high
TEMPLATES = EXPLAIN["_templates"]       # shared Arabic sentences (edge, unknown, summary...)
INFO = load("marker_info.json")        # marker id -> plain "what is this test?" text, {ar, en}
