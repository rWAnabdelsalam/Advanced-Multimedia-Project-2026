"""Reject photos that are too small, blurry, dark or bright, with a clear retake message.

Why: OCR on a bad photo gives wrong numbers. It is safer to ask for a new photo.
"""
import cv2
import numpy as np

MIN_SIDE = 600                   # pixels; below this the letters are too tiny to read
MIN_SHARPNESS = 40               # variance of the Laplacian; below this the photo is blurry
MIN_BRIGHT = 60                  # mean gray level (0 = black, 255 = white)
MAX_INK = 150                    # the darkest 0.1% of pixels must be darker than this (real ink).
# A clean white scan or screenshot is very bright AND has black text, so it passes.
# Only a washed-out photo (flash glare, text faded to light gray) fails.

MESSAGES = {  # problem -> (English, Egyptian Arabic)
    "small": ("The photo is too small. Move closer or use a higher resolution.",
              "الصورة صغيرة. قرّب الموبايل من الورقة أو صوّر بجودة أعلى."),
    "blurry": ("The photo is blurry. Hold the phone still and tap the screen to focus.",
               "الصورة مهزوزة. ثبّت الموبايل واضغط على الشاشة عشان يظبط الفوكس."),
    "dark": ("The photo is too dark. Take it near a window or turn on the light.",
             "الصورة ضلمة. صوّر جنب شباك أو نوّر النور."),
    "bright": ("The text looks washed out. Turn off the flash and avoid glare.",
               "الكلام باهت في الصورة. اقفل الفلاش وابعد عن اللمعة."),
}


def sharpness(gray):
    """Input: gray photo. Output: variance of the Laplacian (higher = sharper).
    The Laplacian finds edges. Sharp text has strong edges, so the values spread widely.
    We resize to 1000 px wide first so big and small photos are measured the same way."""
    small = cv2.resize(gray, (1000, int(1000 * gray.shape[0] / gray.shape[1])))
    return float(cv2.Laplacian(small, cv2.CV_64F).var())


def check_quality(gray):
    """Input: gray photo. Output: dict with ok flag, measurements and retake messages."""
    h, w = gray.shape
    sharp, bright = sharpness(gray), float(gray.mean())
    problems = []
    if min(h, w) < MIN_SIDE:
        problems.append("small")
    if sharp < MIN_SHARPNESS:
        problems.append("blurry")
    if bright < MIN_BRIGHT:
        problems.append("dark")
    if float(np.percentile(gray, 0.1)) > MAX_INK:
        problems.append("bright")
    return {
        "ok": not problems,
        "problems": problems,
        "sharpness": round(sharp, 1),
        "brightness": round(bright, 1),
        "size": [w, h],
        "messages_en": [MESSAGES[p][0] for p in problems],
        "messages_ar": [MESSAGES[p][1] for p in problems],
    }
