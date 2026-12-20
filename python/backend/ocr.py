"""Read the text from the cleaned image with Tesseract, and remember WHERE each line is.

Tesseract is a standard open-source OCR program (originally HP, later Google).
We use it as a ready-made tool through pytesseract; we do not train or change any model.
"""
import re
import shutil
import sys
from pathlib import Path

import pytesseract
from pytesseract import Output

# Find the tesseract program: on the PATH, or inside the conda env this Python runs from.
pytesseract.pytesseract.tesseract_cmd = (
    shutil.which("tesseract") or str(Path(sys.prefix) / "bin" / "tesseract"))

# --psm 6 = "treat the page as one block of text".
# This keeps each table row (name, value, unit, range) together on one line.
CONFIG = "--psm 6"


def line_info(words, width, height):
    """Input: the OCR words of one line (text, left, top, width, height, confidence) and the image size.
    Output: {'text', 'box', 'conf'}. 'box' = [x, y, w, h] as fractions (0-1) of the image, so it
    fits any display size. 'conf' = Tesseract's confidence (0-100) in the line's numbers: the
    lowest score among words with digits (or among all words if the line has no digits)."""
    left = min(w[1] for w in words)
    top = min(w[2] for w in words)
    right = max(w[1] + w[3] for w in words)
    bottom = max(w[2] + w[4] for w in words)
    digits = [w[5] for w in words if re.search(r"\d", w[0])]
    return {"text": " ".join(w[0] for w in words),
            "box": [left / width, top / height, (right - left) / width, (bottom - top) / height],
            "conf": min(digits or [w[5] for w in words])}


def read_lines(img):
    """Input: image as a numpy array. Output: list of lines (see line_info), top to bottom."""
    data = pytesseract.image_to_data(img, lang="eng", config=CONFIG, output_type=Output.DICT)
    height, width = img.shape[:2]
    rows = {}
    for i, text in enumerate(data["text"]):
        if text.strip() and float(data["conf"][i]) >= 0:  # conf -1 = not a word, just layout
            key = (data["block_num"][i], data["par_num"][i], data["line_num"][i])
            rows.setdefault(key, []).append((text.strip(), data["left"][i], data["top"][i],
                                             data["width"][i], data["height"][i], float(data["conf"][i])))
    return [line_info(words, width, height) for _, words in sorted(rows.items())]
