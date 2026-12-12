"""Compare the two versions of the reader on the 30 synthetic reports (Darine).

Inputs : ../data/synthetic/synthetic_truth.csv  (the real values, 382 rows)
         ocr_results.csv                         (Python: OpenCV + Tesseract 5, from 02_ocr_analysis.ipynb)
         js_results.csv                          (website: OpenCV.js + Tesseract.js, from `npm run eval` in web/)
Output : evaluation_summary.csv, EVALUATION.md tables (printed) and the charts in charts/.

Run: python compare_versions.py   (from python/analysis, conda env lablingo)
"""
import json
import sys
from pathlib import Path

import pandas as pd

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "backend"))
from rules import classify, get_range  # noqa: E402  the same rules the app uses

MARKERS = json.loads((HERE.parent / "data" / "markers.json").read_text())


def true_status(row):
    """Low / normal / high of the TRUE value, using the sex printed on that report."""
    low, high = get_range(MARKERS[row.marker], row.sex)
    return classify(row.value, low, high)[0]


def score(truth, read, name):
    """One version's numbers. Every count is a count of test values (rows of the truth table)."""
    read = read[read.preprocessing.astype(str) == "True"].drop_duplicates(["file", "marker"])
    df = truth.merge(read.reindex(columns=["file", "marker", "value_read", "conf", "uncertain", "status_read", "seconds", "suggested"]),
                     on=["file", "marker"], how="left")
    df["found"] = df.value_read.notna()
    df["exact"] = df.found & ((df.value_read - df.value).abs() < 1e-6)
    df["wrong"] = df.found & ~df.exact
    # website only: the number it suggests for a likely lost decimal point (the user must accept it)
    df["exact_with_suggestion"] = df.exact | (df.suggested.notna() & ((df.suggested - df.value).abs() < 1e-6))
    df["uncertain"] = df.uncertain.astype(str) == "True"
    extra = read.merge(truth[["file", "marker"]], on=["file", "marker"], how="left", indicator=True)
    false_pos = int((extra._merge == "left_only").sum())  # a test reported that is not on the paper
    sure = df[df.exact & ~df.uncertain]  # what the app rates without asking (classification is only shown then)
    rated = df[df.found & ~df.uncertain]
    wrong_shown = df[df.wrong & ~df.uncertain]
    n = len(df)
    return df, {
        "version": name,
        "values on the papers": n,
        "found": int(df.found.sum()),
        "found %": round(100 * df.found.mean(), 1),
        "correct (exact)": int(df.exact.sum()),
        "correct %": round(100 * df.exact.mean(), 1),
        "incorrect": int(df.wrong.sum()),
        "correct after accepting the decimal suggestion %": round(100 * df.exact_with_suggestion.mean(), 1),
        "missed": int((~df.found).sum()),
        "false positives": false_pos,
        "incorrect caught by confidence check": int((df.wrong & df.uncertain).sum()),
        "incorrect caught %": round(100 * (df.wrong & df.uncertain).sum() / max(df.wrong.sum(), 1), 1),
        "correct but asked to check %": round(100 * (df.exact & df.uncertain).sum() / max(df.exact.sum(), 1), 1),
        "incorrect shown without warning": len(wrong_shown),
        "values rated without asking": len(rated),
        "classification agreement on rated values %": round(100 * (rated.status_read == rated.status_true).mean(), 1),
        "classification agreement on correct values %": round(100 * (sure.status_read == sure.status_true).mean(), 1),
        "seconds per report (mean)": round(read.groupby("file").seconds.first().mean(), 2),
    }


def main():
    truth = pd.read_csv(HERE.parent / "data" / "synthetic" / "synthetic_truth.csv")
    py = pd.read_csv(HERE / "ocr_results.csv")
    # the sex printed on each synthetic report (read by the Python OCR from the "Sex:" line)
    sex = py[py.preprocessing.astype(str) == "True"].groupby("file").sex_read.first()
    truth["sex"] = truth.file.map(sex)
    truth["status_true"] = truth.apply(true_status, axis=1)
    out, frames = [], {}
    for name, file in [("Python (OpenCV + Tesseract 5)", "ocr_results.csv"), ("Website (OpenCV.js + Tesseract.js)", "js_results.csv")]:
        if (HERE / file).exists():
            frames[name], row = score(truth, pd.read_csv(HERE / file), name)
            out.append(row)
    table = pd.DataFrame(out).set_index("version").T
    table.to_csv(HERE / "evaluation_summary.csv")
    print(table.to_markdown())
    return truth, frames, table


if __name__ == "__main__":
    main()
