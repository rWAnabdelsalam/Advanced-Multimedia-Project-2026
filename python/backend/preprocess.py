"""Clean a phone photo of a lab report so OCR can read it.

Steps: grayscale -> resize -> denoise -> deskew -> contrast (CLAHE) -> adaptive threshold.
Every stage is returned as an image too, so the UI can show 'before and after'.
"""
import cv2
import numpy as np

TARGET_WIDTH = 2400  # every photo is scaled to this width; small text needs enough pixels


def to_gray(img):
    """Input: colour (BGR) or gray image. Output: gray image. Colour does not help to read text."""
    return img if img.ndim == 2 else cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)


def resize(gray):
    """Input: gray image. Output: the same image scaled to TARGET_WIDTH pixels wide."""
    scale = TARGET_WIDTH / gray.shape[1]
    method = cv2.INTER_CUBIC if scale > 1 else cv2.INTER_AREA  # smooth when enlarging, sharp when shrinking
    return cv2.resize(gray, None, fx=scale, fy=scale, interpolation=method)


def denoise(gray):
    """Input: gray image. Output: image with the camera grain removed.
    Non-local means: each pixel is replaced by an average of pixels whose small neighbourhoods
    look similar, so grain disappears but letter edges stay sharp. A plain Gaussian blur left
    specks that the threshold turned into fake 'letters' (see EXPLAINER.md for the numbers)."""
    return cv2.fastNlMeansDenoising(gray, None, h=10, templateWindowSize=7, searchWindowSize=21)


def rotate(img, angle, fill=255):
    """Input: image, angle in degrees, colour for the empty corners. Output: rotated image."""
    h, w = img.shape
    matrix = cv2.getRotationMatrix2D((w / 2, h / 2), angle, 1.0)
    return cv2.warpAffine(img, matrix, (w, h), borderValue=fill)


def find_skew_angle(gray):
    """Input: gray image. Output: the angle (degrees) that makes the text lines horizontal.

    Projection profile idea: when text lines are straight, the ink per row jumps between
    'full' (a text line) and 'empty' (the gap), so the row sums vary a lot. We try angles
    from -6 to +6 degrees and keep the one with the biggest variance.
    """
    small = cv2.resize(gray, (600, int(600 * gray.shape[0] / gray.shape[1])))
    ink = cv2.adaptiveThreshold(small, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY_INV, 15, 10)
    best_angle, best_score = 0.0, -1.0
    for angle in np.arange(-6, 6.25, 0.25):
        score = np.var(rotate(ink, angle, fill=0).sum(axis=1))
        if score > best_score:
            best_angle, best_score = float(angle), score
    return best_angle


def boost_contrast(gray):
    """Input: gray image. Output: image with local contrast boosted by CLAHE.
    CLAHE works on small tiles, so a shadowed corner gets lifted without over-brightening the rest."""
    return cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(gray)


def binarize(gray):
    """Input: gray image. Output: black text on a pure white page.
    Adaptive threshold picks its own cut-off for every 51x51 neighbourhood,
    so a shadow does not turn a whole area black like a single global threshold would."""
    return cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 51, 15)


def preprocess(img):
    """Input: decoded photo. Output: (clean image for OCR, dict of named stages, skew angle)."""
    gray = to_gray(img)
    smooth = denoise(resize(gray))
    angle = find_skew_angle(smooth)
    straight = rotate(smooth, angle)
    contrast = boost_contrast(straight)
    clean = binarize(contrast)
    stages = {"gray": gray, "straight": straight, "contrast": contrast, "threshold": clean}
    return clean, stages, angle
