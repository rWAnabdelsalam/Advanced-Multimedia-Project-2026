"""Compare each value with its normal range and label it low, normal or high.

These are plain if/else rules written by us, using ranges from data/markers.json.
"""
from loaders import MARKERS

EDGE = 0.05  # a normal value within 5% of a limit is marked "near the edge"
FAR = 5      # a value 5x beyond a limit is probably an OCR slip (4.6 read as 46): ask to check


def get_range(marker, sex):
    """Input: marker entry from markers.json and sex ('male', 'female' or None). Output: (low, high).
    None means 'no limit on this side'. If the sex is unknown and the range depends on sex,
    we use the wider range, so we never flag a value that is normal for either sex."""
    ranges = marker["range"]
    if "any" in ranges:
        return tuple(ranges["any"])
    if sex in ranges:
        return tuple(ranges[sex])
    lows = [r[0] for r in ranges.values() if r[0] is not None]
    highs = [r[1] for r in ranges.values() if r[1] is not None]
    return (min(lows) if lows else None, max(highs) if highs else None)


def classify(value, low, high):
    """Input: value and its limits. Output: (status, near_edge).
    status is 'low', 'normal' or 'high'; near_edge is True for a normal value close to a limit."""
    if low is not None and value < low:
        return "low", False
    if high is not None and value > high:
        return "high", False
    near = any(limit is not None and abs(value - limit) <= EDGE * abs(limit)
               for limit in (low, high))
    return "normal", near


def looks_misread(value, low, high):
    """Input: value and limits. Output: True if the value is so far out that OCR probably misread it."""
    return (high is not None and value > FAR * high) or (low is not None and value < low / FAR)


def apply_rules(results, sex):
    """Input: parsed results and sex. Output: same results with range, status, near_edge, check_value."""
    for r in results:
        low, high = get_range(MARKERS[r["marker"]], sex)
        r["range"] = [low, high]
        r["status"], r["near_edge"] = classify(r["value"], low, high)
        r["check_value"] = looks_misread(r["value"], low, high) or r.get("decimal_fixed", False)
    return results
