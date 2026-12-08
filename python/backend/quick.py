"""Up to three one-click questions about THIS report, each with a ready Egyptian Arabic answer.
Answers come from the explanation texts and from simple arithmetic on the numbers (no text
generation), so they appear instantly and no extra server call is needed."""
from loaders import TEMPLATES as T


def gap(r):
    """Input: a low/high result. Output: how far it is beyond the limit, as a fraction of that limit."""
    limit = r["range"][0] if r["status"] == "low" else r["range"][1]
    return abs(r["value"] - limit) / abs(limit) if limit else 0


def gap_answer(r):
    """Input: a low/high result. Output: Arabic sentence with the exact distance from the limit."""
    low = r["status"] == "low"
    limit = r["range"][0] if low else r["range"][1]
    diff = abs(r["value"] - limit)
    return T["quick_gap_low" if low else "quick_gap_high"].format(
        value=round(r["value"], 2), unit=r["unit"], limit=limit, diff=round(diff, 2), pct=round(100 * gap(r)))


def quick_questions(results, doctor):
    """Input: rated results and the 3 doctor questions. Output: list of up to 3 {'q', 'a'}."""
    flagged = sorted((r for r in results if r["status"] != "normal"), key=gap, reverse=True)
    edge = [r for r in results if r["status"] == "normal" and r["near_edge"]]
    out = []
    if flagged:
        top = flagged[0]
        out.append({"q": T["quick_meaning_" + top["status"]].format(name=top["name_ar"]), "a": top["text_ar"]})
        out.append({"q": T["quick_gap_q"].format(name=top["name_ar"]), "a": gap_answer(top)})
    else:
        names = "، ".join(r["name_ar"] for r in edge)
        out.append({"q": T["quick_all_q"], "a": T["quick_all_a"] + (T["quick_all_near"].format(names=names) if edge else "")})
        if edge:
            out.append({"q": T["quick_edge_q"].format(name=edge[0]["name_ar"]), "a": edge[0]["text_ar"]})
    out.append({"q": T["quick_doctor_q"], "a": "\n".join(f"• {q}" for q in doctor)})
    return out[:3]
