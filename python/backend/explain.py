"""Attach the pre-written Egyptian Arabic text to each result, and build the summary
and three 'questions to ask your doctor' from fixed templates (no text generation)."""
from loaders import EXPLAIN, INFO, MARKERS, TEMPLATES


def explain(results, unknown):
    """Input: rated results and unknown tests. Output: none; adds names and Arabic text in place."""
    for r in results:
        marker = MARKERS[r["marker"]]
        r["name_en"], r["name_ar"] = marker["en"], marker["ar"]
        r["about_ar"], r["about_en"] = INFO[r["marker"]]["ar"], INFO[r["marker"]]["en"]
        text = EXPLAIN[r["marker"]][r["status"]]
        if r["near_edge"]:
            text += " " + TEMPLATES["edge"]
        if r["check_value"]:
            text = TEMPLATES["check_value"] + " " + text
        r["text_ar"] = text
    for u in unknown:
        u["text_ar"] = TEMPLATES["unknown"]


def summary(results):
    """Input: rated results. Output: (number needing attention, Arabic summary sentence)."""
    count = sum(r["status"] != "normal" for r in results)
    if count == 0:
        return 0, TEMPLATES["summary_none"]
    if count == 1:
        return 1, TEMPLATES["summary_one"]
    return count, TEMPLATES["summary_some"].format(count=count)


def doctor_questions(results):
    """Input: rated results. Output: exactly 3 Arabic questions.
    The first ones are about abnormal markers; general questions fill the rest."""
    questions = []
    for r in results:
        if r["status"] != "normal" and len(questions) < 2:
            template = TEMPLATES["question_" + r["status"]]
            questions.append(template.format(name=r["name_ar"]))
    for general in TEMPLATES["questions_general"]:
        if len(questions) < 3:
            questions.append(general)
    return questions
