# Lab Fahmi – Data Analysis Report

Two notebooks, run in this order:

| Notebook | Owner | Requirement | What it does |
|---|---|---|---|
| [`01_data_engineering.ipynb`](01_data_engineering.ipynb) | Ramez | Data collection | Why this idea (numbers from `markers.json`), load, run the OCR pipeline, inspect, clean, merge, new features → saves `analysis_table.csv` |
| [`02_ocr_analysis.ipynb`](02_ocr_analysis.ipynb) | Darine | Data analysis + visualization | Graphs, accuracy with/without preprocessing, error types, OCR confidence, low/normal/high agreement, conclusions |

Libraries: pandas, matplotlib, seaborn.

**Why we picked this idea (from notebook 1):** our reference table has **42 tests in 10 panels**, printed under **163 different names** (3.9 per test on average, e.g. ALT / SGPT / GPT), and **8 tests (19%)** have different normal ranges for men and women. A patient cannot easily read that alone, in English abbreviations.

## 1. Goal
Measure how well Lab Fahmi reads lab reports. Lab Fahmi takes a photo, cleans it with OpenCV, reads it with Tesseract OCR, and rates each value. The analysis answers four questions:
- How many values does it find, and how many does it read exactly?
- Does image preprocessing help?
- What kinds of mistakes happen, and does the app warn the user about them?
- Is the final rating (low / normal / high) correct?

## 2. The data
| Source | What it holds | Rows |
|---|---|---|
| Ground truth (the synthetic reports we generated) | file, panel, marker, true value, unit | 382 |
| Reference ranges (`data/markers.json`) | normal range for each test | – |
| OCR results (`ocr_results.csv`, cached) | what the app read: value, confidence, uncertain flag, status, time | 514 |

The test set has **30 synthetic report images** that we made ourselves. The app read every image twice: once **with** preprocessing and once **without** it. The real user reports are not included because they contain a patient name.

## 3. Wrangling and cleaning
1. **Types:** checked every column's dtype. Text is stored as strings, values as floats, flags as booleans.
2. **Missing values and duplicates:** none in the ground truth (0 missing values, 0 duplicate rows).
3. **`clean()` function:** drops rows whose value is not numeric, drops duplicate (file, marker) pairs, and trims and lower-cases names. It dropped 0 rows, so the data was already tidy.
4. **Merge:** the truth and the OCR results are joined with an *outer* merge on file + marker, so a value the app missed stays as a row with an empty read.
5. **New features:**
   - `found`: did the app read a value?
   - `exact`: does the read value equal the true value?
   - `rel_error`: relative error.
   - `error_type`: one of exact / missed / decimal shift / other.
   - `status_true`: the correct rating, computed from the reference range.
   - `position`: where the row sits on the page.

## 4. Exploratory analysis (graphs)
- **Tests per panel** and **tests per report** (bar charts): the panels are balanced, and each report has about 13 tests.
- **Value ÷ upper limit** (boxplot per panel): shows how far values sit from their normal range.
- **Status share** (stacked bar): 66% of values are normal, 18.6% high and 15.4% low. This gives enough abnormal cases to test the ratings.

## 5. OCR accuracy results
| | Found | Exact |
|---|---|---|
| Without preprocessing | 35.6% | 29.6% |
| **With preprocessing** | **98.4%** | **95.8%** |

- **Error types** with preprocessing:

  | Error type | Share |
  |---|---|
  | Exact | 95.8% |
  | Missed | 1.6% |
  | Decimal shift (e.g. 9.7 → 97) | 1.0% |
  | Other | 1.6% |

  Without preprocessing, 64.4% of values were missed.
- **Hardest tests** (lowest exact rate):

  | Test | Exact |
  |---|---|
  | MCHC | 77.8% |
  | Serum iron | 77.8% |
  | AST | 80% |
  | CRP | 81.8% |
  | Vitamin B12 | 83.3% |

  These are short names or small numbers, which are easy to misread.
- **Confidence vs. correctness** (violin plot): wrong reads tend to have lower confidence. Of the 10 wrong values, the app flagged 6 (60%) with "please confirm". It also flagged 18.9% of correct values (false alarms). This is a deliberately safe trade-off.
- **Speed:** preprocessing raises the average time from 0.66 s to 1.10 s per image (1.5 s at most). That is cheap for a 3× gain in accuracy.

## 6. Rating accuracy
A confusion heatmap compares the true rating with the app's rating (low / normal / high). They **agree 96.3%** of the time in this notebook, which uses the male range for every report. Re-checked with each report’s own sex in `compare_versions.py`, agreement is **99.0%** on the 301 values the app rates without asking (see EVALUATION.md).

## 7. Correlation
A heatmap of the CBC values shows correlations near 0. This is expected: the synthetic values were generated independently. Real patients would show links, such as hemoglobin with hematocrit.

## 8. Conclusions
1. **Preprocessing is essential:** it raises exact reads from 29.6% to 95.8%, and found values from 35.6% to 98.4%.
2. **The app is accurate enough to be useful:** 96% of values are exact and 96% of ratings are correct.
3. **Most remaining errors are caught:** 60% of wrong values are flagged for the user to confirm. The ones not flagged are the main risk. This is why the app always tells users to check with a doctor.
4. **Weak spots:** short test names (MCHC, AST, CRP) and decimal points. A future improvement could check whether a value is plausible for that test and catch decimal shifts.
5. **Cost:** about 1 s per report, so it is fine for a phone or web app.

## 9. Limitations
- The images are synthetic and clean. Real photos (blur, shadows, other lab layouts) will score lower.
- There are only 30 reports and 10 wrong values, so the "flagged %" is a rough estimate.
- The correlation analysis has no medical meaning on synthetic data.

## 10. How to rerun

```bash
cd python
pip install -r requirements.txt        # plus the Tesseract program (see README)
cd analysis
jupyter nbconvert --to notebook --execute --inplace 01_data_engineering.ipynb
jupyter nbconvert --to notebook --execute --inplace 02_ocr_analysis.ipynb
```

Notebook 1 reuses `ocr_results.csv` if it exists; delete that file to re-read all 30 photos (about one minute). We checked that a fresh install gives the same numbers.
