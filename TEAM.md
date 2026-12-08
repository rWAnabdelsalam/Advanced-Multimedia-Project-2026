# Who did what — Lab Fahmi

We chose the problem together as a team. Then each of us owned one part of the Python code (or one notebook) and one requirement of the presentation.

| Member | Code they own | Presentation requirement |
|---|---|---|
| **Rwan** | OCR: reading the text off the clean image | Problem statement |
| **Darine** | Data analysis notebook (OCR accuracy) | Data analysis + Data visualization |
| **Ramez** | Data engineering notebook (synthetic data, reference table, cleaning, merging) | Data collection |
| **Abdelrahman** | Image processing: quality check and OpenCV cleaning | Target audience |
| **Mohamed** | Parsing, rules and explanations: from text lines to explained results | Actionable outcomes |

## The problem (all of us)

Egyptian patients get their blood test results as a printed sheet full of English abbreviations (ALT, SGPT, HbA1c, MCHC...), numbers and ranges. Most people, especially older people, cannot tell what each test is, whether their number is fine, or what to ask their doctor, and they wait days for the next appointment or search the internet and get scared. **Lab Fahmi** reads a photo of the report and explains every result in simple Egyptian Arabic, with a voice, so anyone can understand it, and it points them back to their doctor.

## How the parts connect

```
photo ──► Abdelrahman ──► Rwan ──► Mohamed ──► screen + voice
          quality check    OCR      parse, rules,
          + cleaning                explain
                 ▲            ▲            ▲
                 └── Ramez makes the test data; Darine measures how well it all works
```

Every Python file was later converted by Claude into JavaScript with the **same file names and function names** (`python/backend/x.py` → `web/src/engine/x.js`), so the website runs fully online. Each member can open both files side by side; the logic is the same.

---

## Rwan — OCR

**Files:** `python/backend/ocr.py`, `python/backend/results.py`
(online version: `web/src/engine/ocr.js`, `web/src/engine/results.js`)

What to explain:
1. **What OCR is:** Tesseract looks at the black-and-white image and turns the shapes of letters into text.
2. **`--psm 6`** ("one block of text"): keeps each table row (name, value, unit, range) together on one line. Other modes split the columns apart.
3. **`read_lines`**: we ask Tesseract for every word with its position (box) and confidence (0–100), then group the words back into lines.
4. **`line_info`**: for each line we keep the text, where it is on the page (for the "show me where this came from" view), and the **lowest confidence among words with digits**, because the number is what matters.
5. **`results.py` → `attach_sources`, `finish`**: link each result to its line on the photo, and if the confidence is below **70** the app marks it "please check this value" and asks the user to confirm it.
6. Numbers from Darine's notebook to quote: of the 10 wrong values, the app flagged 6; preprocessing raises found values from 35.6% to 98.4%.

**Requirement: Problem statement** — the paragraph above, plus why existing options fail (doctor's time, scary internet search, English-only apps).

## Darine — Data analysis (OCR accuracy)

**File:** `python/analysis/02_ocr_analysis.ipynb` (report: `python/analysis/DATA_ANALYSIS.md`)

What to explain:
1. It loads `analysis_table.csv` made by Ramez's notebook: one row per test value, the true value and what the app read.
2. **Graphs:** tests per panel, value ÷ upper limit per panel (boxplot), low/normal/high share, accuracy with vs without preprocessing, exact rate per test, error types, confidence violin plot, status confusion heatmap, CBC correlation heatmap.
3. **Results:** with preprocessing **98.4% found, 95.8% exact** (without: 35.6% / 29.6%). Error types: 1.6% missed, 1.0% lost decimal point, 1.6% other. Hardest tests: MCHC, serum iron (77.8%). Low/normal/high agreement **96.3%**.
4. **Conclusions:** preprocessing is essential; the lost decimal point is the main remaining error (our "max" rule catches most); low confidence is a good warning signal; synthetic data has no correlation between tests (a limitation).

**Requirement: Data analysis + Data visualization** — present the graphs above and what each one tells us.

## Ramez — Data engineering

**Files:** `python/analysis/01_data_engineering.ipynb`, `python/data/make_synthetic.py`, `python/data/fake_values.py`, `python/data/phone_effects.py`, `python/data/markers.json`, `python/data/panels.json`, `python/data/DATA_COLLECTION.md`

What to explain:
1. **Why this idea, in numbers:** 42 tests in 10 panels, printed under **163 different names** (3.9 per test), and 8 tests (19%) with separate male/female ranges.
2. **Where the data comes from:** real Egyptian reports (Mendeley *Clinical Laboratory Test Reports*, 24 labs, CC BY 4.0) to learn the layouts; reference ranges from MedlinePlus, Mayo Clinic, ADA, NCEP and others (`DATA_COLLECTION.md`).
3. **Synthetic reports:** `make_synthetic.py` draws 30 fake reports (random panels, names, fonts, about 65% normal values), then `phone_effects.py` makes them look like phone photos (tilt, blur, shadow, grain). We know every true value, so testing needs no hand typing and has no real patient data.
4. **Cleaning and merging:** check types, missing values and duplicates; make values numeric; merge the truth with what the app read (a left join, so "missed" values stay visible).
5. **New features:** `found`, `exact`, `error_type` (exact / decimal shift / other / missed), `status_true`, `position`. Saved as `analysis_table.csv` for Darine.

**Requirement: Data collection.**

## Abdelrahman — Image processing

**Files:** `python/backend/quality.py`, `python/backend/preprocess.py`
(online version: `web/src/engine/quality.js`, `web/src/engine/preprocess.js`)

What to explain, in pipeline order:
1. **`check_quality`**: before reading, reject photos that are too small (<600 px), too blurry (Laplacian variance <40), too dark, or too faded, and tell the user how to retake.
2. **`to_gray`**: colour is not needed to read text.
3. **`resize`**: make the page about 2400 px wide so letters are big enough for Tesseract.
4. **`denoise`**: remove camera grain (non-local means in Python; the closest OpenCV.js filter online, see README).
5. **`find_skew_angle` + `rotate`**: try angles from −6° to +6°; the right angle makes text rows line up, so the row sums have the highest variance.
6. **`boost_contrast`**: CLAHE, local contrast, fixes shadows on one side of the page.
7. **`binarize`**: adaptive threshold, black text on white even when lighting changes across the page.
8. The result: 35.6% → 98.4% of values found (Darine's notebook).

**Requirement: Target audience** — Egyptian patients and their families, especially older people and anyone not comfortable with English or medical terms; hence large text, Arabic voice, simple words, and photo tips.

## Mohamed — Parsing, rules and explanations

**Files:** `python/backend/names.py`, `parser.py`, `units.py`, `panels.py`, `rules.py`, `explain.py`, `quick.py`, `compare.py`, `narration.py`
(online version: the same names in `web/src/engine/`)

What to explain:
1. **`names.py`**: match a printed name to one of our 42 tests, even with OCR mistakes (`0` ↔ `O`, `1` ↔ `l`) and different spellings (`SGPT` = ALT), using `difflib` similarity.
2. **`parser.py`**: find the number on each line with a regular expression, handle `<` / `>` signs and commas; `detect_sex` reads "Male/Female" from the header.
3. **`units.py`, `panels.py`**: check the unit, and detect which panels (CBC, liver...) are on the report.
4. **`rules.py`**: pick the right range (male/female), classify low / normal / high, mark "near the edge", and `looks_misread` catches impossible values such as a lost decimal point.
5. **`explain.py`**: the Egyptian Arabic text for each result, the summary, and three questions to ask the doctor.
6. **`quick.py`, `compare.py`, `narration.py`**: quick answers, comparing two reports over time, and the script that the voice reads.

**Requirement: Actionable outcomes** — what the user can do with the results: understand each number, see what needs attention first, get questions for the doctor, save and compare reports over time, export a PDF summary, listen in Arabic. The app never diagnoses or suggests medicine.

---

## Shared files (whole team, converted by Claude)

| File | What it is |
|---|---|
| `python/backend/main.py`, `report_api.py`, `account_api.py`, `records_api.py`, `auth.py`, `db.py` | The original FastAPI web API: analyze, accounts, saved results |
| `python/backend/pipeline.py`, `loaders.py` | Runs all parts in order; loads the JSON data |
| `python/backend/tts.py`, `speech_api.py`, `speech_chunks.py`, `speech_text.py` | The Egyptian Arabic voice (Google Gemini) |
| `web/` | The online website (React), converted by Claude from the Python code |
