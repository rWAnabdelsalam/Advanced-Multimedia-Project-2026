"""Draw 30 fake lab reports with known true values (no real patient data).

Run:  python data/make_synthetic.py
Out:  data/synthetic/report_01.jpg ... and data/synthetic/synthetic_truth.csv
"""
import csv, json, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from phone_effects import phone_effects
from fake_values import fake_value, range_text

HERE = Path(__file__).parent
OUT = HERE / "synthetic"
MARKERS = json.loads((HERE / "markers.json").read_text(encoding="utf-8"))
PANELS = json.loads((HERE / "panels.json").read_text(encoding="utf-8"))
FONTS = ["/System/Library/Fonts/Supplemental/Arial.ttf",
         "/System/Library/Fonts/Supplemental/Courier New.ttf",
         "/System/Library/Fonts/Supplemental/Times New Roman.ttf"]


def load_font(path, size):
    """Input: font file path and size. Output: that font, or Pillow's built-in one if missing."""
    return ImageFont.truetype(path, size) if Path(path).exists() else ImageFont.load_default(size)


def draw_report(n):
    """Input: report number. Output: (clean image, truth rows). Mixes 2-4 random panels."""
    sex = random.choice(["male", "female"])
    font_path = random.choice(FONTS)
    big, small = load_font(font_path, 40), load_font(font_path, random.randint(22, 27))
    cols = random.choice([(70, 560, 740, 930), (90, 620, 800, 980)])  # name, result, unit, range
    img = Image.new("L", (1240, 1754), 255)  # A4 page at 150 dpi
    d = ImageDraw.Draw(img)
    d.text((70, 60), f"Demo Medical Laboratory #{n}", font=big, fill=0)
    d.text((70, 130), f"Patient: Sample {n:02d}   Sex: {sex.title()}   Age: {random.randint(18, 80)}", font=small, fill=0)
    y, rows = 210, []
    for panel in random.sample(sorted(PANELS), random.randint(2, 4)):
        d.text((cols[0], y), PANELS[panel]["en"].upper(), font=big, fill=0)
        y += 55
        for x, head in zip(cols, ["Test", "Result", "Unit", "Reference Range"]):
            d.text((x, y), head, font=small, fill=90)
        y += 40
        for key, m in MARKERS.items():
            if m["panel"] != panel:
                continue
            lo, hi = m["range"].get(sex) or m["range"]["any"]
            value = fake_value(lo, hi)
            texts = [random.choice(m["aliases"]), value, m["unit"], range_text(lo, hi)]
            for x, text in zip(cols, texts):
                d.text((x, y), text, font=small, fill=0)
            rows.append([f"report_{n:02d}.jpg", panel, key, value, m["unit"]])
            y += 38
        y += 30
    return img, rows


def main():
    """Draw 30 reports, save them as JPEGs and write all true values to one CSV."""
    random.seed(42)
    np.random.seed(42)
    OUT.mkdir(exist_ok=True)
    all_rows = []
    for n in range(1, 31):
        img, rows = draw_report(n)
        phone_effects(img).save(OUT / f"report_{n:02d}.jpg", quality=85)
        all_rows += rows
    with open(OUT / "synthetic_truth.csv", "w", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows([["file", "panel", "marker", "value", "unit"]] + all_rows)
    print(f"Saved 30 reports and {len(all_rows)} true values to {OUT}")


if __name__ == "__main__":
    main()
