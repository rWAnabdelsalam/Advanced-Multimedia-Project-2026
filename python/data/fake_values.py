"""Random but realistic marker values, and range text as labs print it.

Used by make_synthetic.py. Kept separate so each file stays small.
"""
import random


def fake_value(lo, hi):
    """Input: normal limits (None = no limit). Output: value as text, normal about 65% of the time."""
    # Only a side with a real limit can be "abnormal" (LDL has no lower limit).
    sides = [s for s, limit in (("low", lo), ("high", hi)) if limit is not None]
    lo = hi * 0.7 if lo is None else lo  # realistic floor, e.g. HbA1c about 4%
    hi = lo * 1.6 if hi is None else hi  # realistic ceiling, e.g. HDL about 64
    side = "normal" if random.random() < 0.65 else random.choice(sides)
    if side == "normal":
        v = random.uniform(lo, hi)
    elif side == "low":
        v = random.uniform(lo * 0.7, lo)
    else:
        v = random.uniform(hi, hi * 1.4)
    digits = 2 if hi < 3 else 1 if hi < 50 else 0
    return f"{v:.{digits}f}"


def range_text(lo, hi):
    """Input: limits. Output: the range as labs print it, e.g. '13.5 - 17.5' or '< 200'."""
    return f"< {hi}" if lo is None else f"> {lo}" if hi is None else f"{lo} - {hi}"
