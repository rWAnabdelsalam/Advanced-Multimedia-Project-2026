"""Compare two reports test by test. We only compare numbers of the same test with the same unit,
and we never say 'better' or 'worse': an increase can be good or bad depending on the test."""
from loaders import TEMPLATES as T
from units import same_unit

MEANINGFUL = 10  # a change of 10% or more is worth mentioning
LABEL = {"low": "أقل من الطبيعي", "normal": "طبيعي", "high": "أعلى من الطبيعي"}


def row(prev, cur):
    """Input: the same test from the older and the newer report. Output: one comparison row;
    'skip' says why numbers were not compared (different unit, or a value still unconfirmed)."""
    base = {"marker": cur["marker"], "name_ar": cur["name_ar"], "name_en": cur["name_en"], "unit": cur["unit"],
            "prev": prev["value"], "cur": cur["value"], "range": cur["range"],
            "prev_status": prev["status"], "cur_status": cur["status"], "skip": None}
    if not same_unit(prev.get("unit_read"), cur.get("unit_read")):
        base["skip"] = T["cmp_unit"]
    elif prev.get("uncertain") or cur.get("uncertain"):
        base["skip"] = T["cmp_check"]
    else:
        base["diff"] = round(cur["value"] - prev["value"], 2)
        base["pct"] = round(100 * base["diff"] / prev["value"], 1) if prev["value"] else None
        base["meaningful"] = base["pct"] is None and base["diff"] != 0 or abs(base["pct"] or 0) >= MEANINGFUL \
            or prev["status"] != cur["status"]
    return base


def sentence(r):
    """Input: a meaningful row. Output: one neutral Arabic sentence (numbers, direction, status)."""
    text = T["cmp_line"].format(name=r["name_ar"], prev=r["prev"], cur=r["cur"], unit=r["unit"],
                                dir=T["cmp_up"] if r["diff"] > 0 else T["cmp_down"], diff=abs(r["diff"]),
                                pct=abs(r["pct"]) if r["pct"] is not None else "-")
    if r["prev_status"] != r["cur_status"]:
        text += T["cmp_status"].format(prev_label=LABEL[r["prev_status"]], cur_label=LABEL[r["cur_status"]])
    return text


def compare(previous, current):
    """Input: result lists of the older and newer report. Output: {'rows', 'explanation_ar'}."""
    old = {r["marker"]: r for r in previous}
    rows = [row(old[r["marker"]], r) for r in current if r["marker"] in old]
    changed = [r for r in rows if r.get("meaningful")]
    if not rows:
        text = T["cmp_nothing"]
    elif not changed:
        text = T["cmp_none"] + " " + T["cmp_end"]
    else:
        text = "\n".join([T["cmp_head"].format(n=len(changed))] + [sentence(r) for r in changed[:6]] + [T["cmp_end"]])
    return {"rows": sorted(rows, key=lambda r: not r.get("meaningful")), "explanation_ar": text}
