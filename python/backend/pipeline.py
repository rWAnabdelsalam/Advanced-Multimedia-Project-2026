"""The whole Lab Fahmi pipeline in one place: photo in, explained results out.

main.py (the web API) and evaluate.py (our accuracy test) both call analyze().
"""
import cv2
import numpy as np

from loaders import TEMPLATES
from ocr import read_lines
from panels import detect_panels
from parser import detect_sex, parse_report
from preprocess import preprocess, to_gray
from quality import check_quality
from results import attach_sources, finish


def decode(data):
    """Input: raw uploaded bytes. Output: image as a numpy array, or None if not an image.
    Decoding happens in memory; the photo is never written to disk."""
    return cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)


def analyze(img, sex=None, clean=True, check=True):
    """Input: photo, optional sex, and switches for preprocessing and the quality check
    (evaluate.py turns them off to measure their effect). Output: a JSON-ready dict."""
    quality = check_quality(to_gray(img))
    if check and not quality["ok"]:
        return {"quality": quality, "stages": {}}
    if clean:
        ocr_img, stages, angle = preprocess(img)
    else:
        ocr_img, stages, angle = to_gray(img), {}, 0.0
    lines = read_lines(ocr_img)
    texts = [line["text"] for line in lines]
    text = "\n".join(texts)
    sex = sex or detect_sex(text)
    known, unknown = parse_report(texts)
    attach_sources(known, unknown, lines)
    return {"quality": quality, "stages": stages, "skew_angle": angle, "sex": sex,
            **finish(known, unknown, sex, detect_panels(text)),
            "disclaimer_ar": TEMPLATES["disclaimer"], "ocr_lines": texts}
