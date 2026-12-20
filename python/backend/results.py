"""Turn parsed results into everything the screen needs. Used by the first analysis AND by
/recheck (after the user confirms a value), so both always go through the same rules."""
from explain import doctor_questions, explain, summary
from loaders import PANELS
from narration import is_critical, narration
from quick import quick_questions
from rules import apply_rules

MIN_CONF = 70  # Tesseract confidence (0-100) below which a number must be confirmed by the user


def attach_sources(known, unknown, lines):
    """Input: results and the OCR lines (text, box, conf). Output: none; each result gets the
    'box' of its line in the photo and 'conf' (OCR confidence), so we can show where it was read."""
    where = {}
    for line in lines:
        where.setdefault(line["text"], line)
    for r in known + unknown:
        line = where.get(r.get("line", ""))
        if line:
            r["box"], r["conf"] = line["box"], line["conf"]


def finish(known, unknown, sex, panel_ids):
    """Input: results, unknown tests, sex and the panel ids to show (in order).
    Output: dict with panels, unknown, summary and questions. Never guesses: a value the OCR is
    unsure about is marked 'uncertain' until the user confirms it."""
    apply_rules(known, sex)
    for r in known:
        if r.get("confirmed"):
            r["check_value"] = False
        r["uncertain"] = not r.get("confirmed") and (r["check_value"] or r.get("conf", 100) < MIN_CONF)
        r["critical"] = is_critical(r)  # past a danger limit: the site shows "contact your doctor today"
    explain(known, unknown)
    for p in {r["panel"] for r in known} - set(panel_ids):
        panel_ids.append(p)
    count, summary_ar = summary(known)
    doctor = doctor_questions(known)
    return {"panels": [{"id": p, "en": PANELS[p]["en"], "ar": PANELS[p]["ar"],
                        "markers": [r for r in known if r["panel"] == p]} for p in panel_ids],
            "unknown": unknown, "attention_count": count, "summary_ar": summary_ar,
            "questions_ar": doctor, "quick_ar": quick_questions(known, doctor),
            "spoken_ar": narration(known, panel_ids)}
