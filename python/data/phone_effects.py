"""Make a clean, flat report look like a photo taken with a phone.

Used by make_synthetic.py. Kept separate so each file stays small.
"""
import random
import numpy as np
from PIL import Image, ImageFilter


def phone_effects(img):
    """Input: clean page. Output: the page looking like a phone photo (tilt, blur, shadow, noise)."""
    img = img.rotate(random.uniform(-4, 4), expand=True, fillcolor=255)
    img = img.filter(ImageFilter.GaussianBlur(random.uniform(0.3, 1.2)))
    a = np.asarray(img, dtype=np.float32)
    shadow = np.linspace(random.uniform(0.55, 0.9), 1.0, a.shape[1])  # one side darker
    a = a * (shadow if random.random() < 0.5 else shadow[::-1])
    a = a + np.random.normal(0, random.uniform(3, 10), a.shape)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
