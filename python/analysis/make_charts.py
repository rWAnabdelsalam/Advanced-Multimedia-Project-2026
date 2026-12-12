"""Presentation charts in the Lab Fahmi colours (Darine). Run after compare_versions.py.
Output: charts/*.png (1600 px wide, white background, large labels)."""
from pathlib import Path

import matplotlib.pyplot as plt
import pandas as pd

from compare_versions import HERE, main, score

INK, GREEN, MINT, GREY, CORAL = "#0E3527", "#3BB387", "#E6F2EC", "#9DB7AB", "#C8414F"
OUT = HERE / "charts"
OUT.mkdir(exist_ok=True)
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 15, "axes.titlesize": 19, "axes.titleweight": "bold",
                     "axes.edgecolor": "#B8CCC1", "axes.labelcolor": INK, "xtick.color": INK, "ytick.color": INK,
                     "axes.spines.top": False, "axes.titlecolor": INK, "text.color": INK, "axes.spines.right": False, "figure.dpi": 200})


def save(fig, name):
    fig.tight_layout()
    fig.savefig(OUT / name, facecolor="white")
    plt.close(fig)
    print("saved", OUT / name)


def label_bars(ax, bars, fmt="{:.1f}%"):
    for b in bars:
        ax.text(b.get_x() + b.get_width() / 2, b.get_height() + 1.2, fmt.format(b.get_height()), ha="center", fontsize=14, color=INK, fontweight="bold")


truth, frames, table = main()
py_raw = pd.read_csv(HERE / "ocr_results.csv")
raw_df, raw = score(truth, py_raw.assign(preprocessing=py_raw.preprocessing.astype(str).map({"False": "True", "True": "skip"})), "without")
py_df = frames["Python (OpenCV + Tesseract 5)"]
py = table["Python (OpenCV + Tesseract 5)"]

# 1. before vs after preprocessing (Python)
fig, ax = plt.subplots(figsize=(8, 4.5))
x = [0, 1]
b1 = ax.bar([i - 0.2 for i in x], [raw["found %"], raw["correct %"]], 0.38, color=GREY, label="Without OpenCV cleaning")
b2 = ax.bar([i + 0.2 for i in x], [py["found %"], py["correct %"]], 0.38, color=INK, label="With OpenCV cleaning")
label_bars(ax, list(b1) + list(b2))
ax.set_xticks(x, ["Values found", "Values read exactly"]); ax.set_ylim(0, 112); ax.set_ylabel("% of 382 values")
ax.set_title("Image cleaning before OCR (Python, 30 reports)"); ax.legend(frameon=False, loc="upper center", bbox_to_anchor=(0.5, -0.12), ncol=2, fontsize=13)
save(fig, "1_preprocessing.png")

# 2. accuracy per test (Python, with cleaning), lowest 12
acc = py_df.groupby("marker").exact.mean().mul(100).sort_values().head(12)
fig, ax = plt.subplots(figsize=(8, 5.5))
bars = ax.barh(acc.index.str.replace("_", " "), acc.values, color=[CORAL if v < 90 else GREEN for v in acc.values])
for b, v in zip(bars, acc.values):
    ax.text(v + 1, b.get_y() + b.get_height() / 2, f"{v:.0f}%", va="center", fontsize=13, color=INK)
ax.set_xlim(0, 110); ax.set_xlabel("% read exactly"); ax.set_title("12 hardest tests (Python)")
save(fig, "2_accuracy_per_test.png")

# 3. error types
def kinds(df):
    wrong = df[df.wrong]
    ratio = (wrong.value_read / wrong.value)
    decimal = ratio.round(6).isin([10, 0.1, 100, 0.01]).sum()
    return {"Exact": df.exact.sum(), "Missed": (~df.found).sum(), "Decimal point lost": decimal, "Other misread": len(wrong) - decimal}
fig, ax = plt.subplots(figsize=(8, 4.5))
names = list(frames)
kinds_list = ["Missed", "Decimal point lost", "Other misread"]
w = 0.8 / len(names)
for k, n in enumerate(names):
    vals = [kinds(frames[n])[c] for c in kinds_list]
    bars = ax.bar([i + (k - (len(names) - 1) / 2) * w for i in range(3)], vals, w * 0.95, color=[INK, GREEN][k],
                  label="Python" if n.startswith("Python") else "Website")
    for b in bars:
        ax.text(b.get_x() + b.get_width() / 2, b.get_height() + 0.2, int(b.get_height()), ha="center", fontsize=14, fontweight="bold")
ax.set_xticks(range(3), kinds_list); ax.set_ylabel("values (out of 382)")
ax.set_title("Errors by type, out of 382 values"); ax.legend(frameon=False)
save(fig, "3_error_types.png")

# 4. confusion matrix (values rated without asking)
for n, d in frames.items():
    rated = d[d.found & ~d.uncertain]
    cm = pd.crosstab(rated.status_true, rated.status_read).reindex(index=["low", "normal", "high"], columns=["low", "normal", "high"], fill_value=0)
    fig, ax = plt.subplots(figsize=(6, 5))
    ax.imshow(cm.values, cmap=plt.matplotlib.colors.LinearSegmentedColormap.from_list("g", ["white", MINT, GREEN, INK]))
    for i in range(3):
        for j in range(3):
            v = cm.values[i, j]
            ax.text(j, i, v, ha="center", va="center", fontsize=20, fontweight="bold", color="white" if v > cm.values.max() / 2 else INK)
    ax.set_xticks(range(3), ["low", "normal", "high"]); ax.set_yticks(range(3), ["low", "normal", "high"])
    ax.set_xlabel("shown by the app"); ax.set_ylabel("true status")
    short = "python" if n.startswith("Python") else "website"
    ax.set_title(f"Status ({short}): {100 * (rated.status_true == rated.status_read).mean():.1f}% agree")
    for s in ax.spines.values(): s.set_visible(False)
    save(fig, f"4_confusion_{short}.png")

# 5. confidence of correct vs wrong reads (Python)
for n, d in frames.items():
    f = d[d.found & d.conf.notna()]
    short = "python" if n.startswith("Python") else "website"
    fig, ax = plt.subplots(figsize=(8, 4.5))
    bins = range(0, 101, 5)
    ax.hist(f[f.exact].conf, bins=bins, color=GREEN, alpha=0.85, label=f"correct ({f.exact.sum()})")
    ax.hist(f[~f.exact].conf, bins=bins, color=CORAL, alpha=0.95, label=f"wrong ({(~f.exact).sum()})")
    ax.axvline(70, color=INK, ls="--", lw=2); ax.text(69, ax.get_ylim()[1] * 0.9, "below 70: app asks\nthe user to check", ha="right", color=INK, fontsize=13)
    ax.set_xlabel("OCR confidence of the line"); ax.set_ylabel("values"); ax.legend(frameon=False, loc="upper left")
    ax.set_title(f"OCR confidence: correct vs wrong ({short})")
    save(fig, f"5_confidence_{short}.png")

# 6. Python vs website
if len(frames) == 2:
    cols = ["found %", "correct %", "incorrect caught %"]
    fig, ax = plt.subplots(figsize=(8, 4.5))
    py_v = [table.iloc[:, 0][c] for c in cols]; js_v = [table.iloc[:, 1][c] for c in cols]
    b1 = ax.bar([i - 0.2 for i in range(3)], py_v, 0.38, color=INK, label="Python (Tesseract 5)")
    b2 = ax.bar([i + 0.2 for i in range(3)], js_v, 0.38, color=GREEN, label="Website (Tesseract.js)")
    label_bars(ax, list(b1) + list(b2))
    ax.set_xticks(range(3), ["Values found", "Read exactly", "Wrong reads caught\nby confidence check"]); ax.set_ylim(0, 115)
    ax.set_ylabel("%"); ax.set_title("Python vs website (30 reports)"); ax.legend(frameon=False, loc="upper center", bbox_to_anchor=(0.5, -0.2), fontsize=13, ncol=2)
    save(fig, "6_python_vs_website.png")
