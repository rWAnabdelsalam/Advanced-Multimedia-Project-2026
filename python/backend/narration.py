"""The spoken explanation: one Egyptian Arabic script built from the verified results.
All wording comes from data/narration_ar.json, so the voice of Lab Fahmi lives in one place.
Values are copied exactly (never rounded); speech_text.py turns them into spoken words later."""
from loaders import load
from quick import gap

N = load("narration_ar.json")
MAX_DETAILED = 4  # results explained one by one; the rest are only named (keeps it ~800-1200 chars)


def num(v):
    """Input: a number. Output: its text without changing it (13.0 -> '13', 4.25 -> '4.25')."""
    return str(int(v)) if float(v).is_integer() else repr(float(v))


def is_critical(r):
    """Input: a result. Output: True if it is past a panic limit AND the user/OCR is sure of it."""
    lo, hi = N["critical_limits"].get(r["marker"], [None, None])
    return not r.get("uncertain") and ((lo is not None and r["value"] < lo) or (hi is not None and r["value"] > hi))


def range_text(lo, hi):
    """Input: limits (None = none). Output: the spoken normal range."""
    if lo is not None and hi is not None:
        return N["range_both"].format(lo=num(lo), hi=num(hi))
    return N["range_hi"].format(hi=num(hi)) if hi is not None else N["range_lo"].format(lo=num(lo))


def detail(r, i):
    """Input: a low/high result and its position. Output: a sentence with value, range, level, meaning."""
    level = N[r["status"] + ("_bit" if gap(r) < 0.1 else "")]
    first = r["text_ar"].split(".")[0] + "."  # the 'what it is' sentence of the existing explanation
    lead = N["transitions"][min(i, len(N["transitions"]) - 1)]
    return lead + N["result"].format(name=r["name_ar"], value=r.get("qualifier", "") + num(r["value"]),
                                     unit=r["unit"], range=range_text(*r["range"]), level=level) + " " + first


def names(rs):
    """Input: results. Output: their Arabic names joined naturally ('أ، ب و ج')."""
    n = [r["name_ar"] for r in rs]
    return n[0] if len(n) == 1 else "، ".join(n[:-1]) + " و" + n[-1]


def narration(results, panel_ids):
    """Input: rated results and the panels shown. Output: the spoken script (plain text, no symbols)."""
    sure = [r for r in results if not r.get("uncertain")]
    unclear = [r for r in results if r.get("uncertain")]
    critical = [r for r in sure if is_critical(r)]
    flagged = sorted((r for r in sure if r["status"] != "normal" and r not in critical), key=gap, reverse=True)
    normal = [r for r in sure if r["status"] == "normal"]
    if critical:
        out = [N["open_critical"]] + [N["critical"].format(name=r["name_ar"], value=num(r["value"]), unit=r["unit"]) for r in critical]
    elif unclear:
        out = [N["open_unclear"]]
    elif not flagged:
        out = [N["open_good"]]
    elif len(flagged) <= max(2, len(sure) // 4):
        out = [N["open_most"].format(n=N["n_one"] if len(flagged) == 1 else N["n_some"])]
    else:
        out = [N["open_several"]]
    used = [p for p in panel_ids if any(r["panel"] == p for r in results)]
    out += [N["panels"][p] for p in used[:2] if p in N["panels"]]
    out += [detail(r, i) for i, r in enumerate(flagged[:MAX_DETAILED])]
    rest = flagged[MAX_DETAILED:]
    if rest:
        out.append(f"وكمان {names(rest)} برا المعدل، وتفاصيلهم قدامك في الشاشة.")
    edge = [r for r in normal if r["near_edge"]]
    plain = [r for r in normal if not r["near_edge"]][:4]
    if plain:
        out.append(N["normal_group" if len(plain) > 1 else "normal_one"].format(names=names(plain)))
    if edge:
        out.append(N["edge"].format(names=names(edge[:2])))
    if unclear:
        out.append(N["unclear"].format(names=names(unclear)))
    important = critical + flagged
    out.append(N["next"].format(names=names(important[:2])) if important else N["next_good"])
    out.append(N["close"])
    return "\n".join(out)
