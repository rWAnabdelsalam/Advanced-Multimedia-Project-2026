# Evaluation: Python prototype vs website engine

Darine · 12 December 2026 · numbers produced by `compare_versions.py` (table: `evaluation_summary.csv`, charts: `charts/`).

## Method

- **Test set:** the 30 synthetic report photos in `python/data/synthetic/` (tilt, shadow, grain added) with **382 known values** in `synthetic_truth.csv`. No real patient data.
- **Python:** `02_ocr_analysis.ipynb` → `ocr_results.csv` (OpenCV + Tesseract 5, `--psm 6`).
- **Website:** `cd web && npm run eval` → `js_results.csv`. It runs the website's own engine files (`web/src/engine/*.js`) in Node with OpenCV.js 4.10 and Tesseract.js 7, so it tests the same code the browser runs.
- **Definitions:** correct = value read equals the true value; incorrect = found but different; missed = not found; false positive = a test reported that is not on the paper; caught = an incorrect value that the app marks "please check" (OCR confidence below 70, a far-out value, a likely lost decimal point, or a different unit).
- **Low / normal / high truth:** the true value rated with the sex printed on that report.
- **Timing:** wall-clock seconds from loading the photo to results, averaged per report (MacBook; the website engine timed in Node, not in a phone browser).

## Results (382 values)

| | Python | Website |
|---|---|---|
| Found | 376 (98.4%) | 376 (98.4%) |
| Correct (exact) | 366 (95.8%) | 326 (85.3%) |
| Correct after accepting the decimal suggestion | 95.8% | 92.7% |
| Incorrect | 10 | 50 (46 are a lost decimal point) |
| Missed | 6 | 6 |
| False positives | 0 | 0 |
| Incorrect caught by the confidence check | 6 of 10 (60%) | 45 of 50 (90%) |
| Incorrect shown without a warning | 4 | 5 |
| Correct values still asked to check | 18.9% | 25.8% |
| Low/normal/high agreement, values rated without asking | 99.0% | 98.4% |
| Seconds per report | 1.1 | 1.7 |

Without OpenCV cleaning (Python): 35.6% found, 29.6% exact.

## The 299 bug

On the sample report (= `report_06.jpg`) the website read Random Glucose **99 as 299**. The cause was the denoise order: bilateral then median left grain dots that grew into a fake stroke before the "99". Median first, then bilateral fixes it and raised exact reads on all 30 reports from 91.4% to 92.7% (counting accepted suggestions). Nothing about the sample was special-cased. Regression tests: `web/tests/ocr.test.js`.

## Known limitation

A confident misread cannot be flagged: on report_06, HDL 48 is read as 43 with confidence 88. The website shows 5 such values out of 382. This is why the app always says to check results with a doctor.
