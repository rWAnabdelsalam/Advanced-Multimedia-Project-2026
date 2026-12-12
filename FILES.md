# Python files: who owns what, and what to tell the TA

Everything below is in `python/`. The **main code** is the pipeline that turns a photo into explained results (section 1). The other files support it: they hold the data, run the server, or make the voice (sections 2–4).

---

## 1. Main code: the pipeline (`python/backend/`)

A photo goes through these files in this order:

```
quality.py → preprocess.py → ocr.py → names.py / parser.py / units.py / panels.py → rules.py → explain.py … → results.py
 Abdelrahman   Abdelrahman     Rwan                    Mohamed                       Mohamed    Mohamed         Rwan
```

### Abdelrahman: Image processing

| File | What it does |
|---|---|
| `quality.py` | Checks the photo before reading it. Rejects photos that are too small, too blurry, too dark or too faded, and tells the user how to retake them. |
| `preprocess.py` | Cleans the photo for OCR in six steps: gray → resize → remove grain → straighten → boost contrast → black and white. |

### Rwan: OCR

| File | What it does |
|---|---|
| `ocr.py` | Runs Tesseract on the clean image. Returns every line with its text, its position on the page and a confidence score. |
| `results.py` | Links each result back to the line it came from (for "show where we read it"). Marks values with confidence below 70 as "please check". |

### Mohamed: Parsing, rules and explanations

| File | What it does |
|---|---|
| `names.py` | Matches a printed name to one of our 42 tests, even with other spellings (SGPT = ALT) or OCR mistakes (0/O, 1/l). |
| `parser.py` | Reads the number on each line, handles `<` / `>` signs, and finds "Male/Female" on the report. |
| `units.py` | Recognises the unit (mg/dL, g/dL…) and checks it matches the test. |
| `panels.py` | Finds which groups of tests (CBC, liver, kidney…) are on the report. |
| `rules.py` | Picks the right normal range (male or female) and labels each value low, normal or high. Marks values near the edge of the range, and catches impossible ones (e.g. a lost decimal point). |
| `explain.py` | Writes the Egyptian Arabic explanation for each result, the summary, and 3 questions to ask the doctor. |
| `quick.py` | Up to 3 one-click questions about this report, each with a ready Arabic answer worked out from the numbers. |
| `compare.py` | Compares two reports from different dates. |
| `narration.py` | Writes the script that the voice reads aloud. |

---

## 2. Data and analysis (`python/data/`, `python/analysis/`)

### Ramez: Data engineering / data collection

| File | What it does |
|---|---|
| `data/markers.json` | Our table of 42 tests: names, other spellings, unit, normal range (male / female). |
| `data/panels.json` | The 10 test groups and the keywords that detect them. |
| `data/make_synthetic.py` | Draws 30 fake lab reports where we know every true value. |
| `data/fake_values.py` | Picks realistic random values (about 65% normal). |
| `data/phone_effects.py` | Makes the fake reports look like phone photos: tilt, blur, shadow, grain. |
| `data/synthetic/` | The 30 reports and `synthetic_truth.csv` (the correct answers). |
| `data/DATA_COLLECTION.md` | Where each piece of data comes from, with the sources for every range. |
| `analysis/01_data_engineering.ipynb` | Why we chose this idea, then load → clean → merge → new features → saves `analysis_table.csv`. |

### Darine: Data analysis and visualization

| File | What it does |
|---|---|
| `analysis/02_ocr_analysis.ipynb` | 9 charts. Accuracy with vs. without image cleaning, error types, confidence, whether the low/normal/high labels are right, and conclusions. |
| `analysis/DATA_ANALYSIS.md` | The written report of both notebooks. |
| `analysis/ocr_results.csv`, `analysis_table.csv` | Output files made by the notebooks (no need to present them). |

---

## 3. The "extra" files, and what to tell the TA

These are not one person's part. They are the glue that turns our pipeline into a usable app. If the TA asks, say:

> "These files don't do any image processing or analysis. They connect our pipeline to the website: they receive the photo, run our code in order, save results for users, and read the explanation aloud. We built them together as a team."

| File | What to tell the TA |
|---|---|
| `pipeline.py` | "This is the conductor: it calls each member's code in order, from quality check to explanation. It shows how our five parts connect." |
| `loaders.py` | "Loads our JSON data files (tests, ranges, Arabic texts) once, so every part uses the same data." |
| `main.py` | "The web server, built with FastAPI. The website sends the photo to `/analyze` and gets the results back as JSON." |
| `report_api.py` | "Endpoints for re-checking a value the user corrected and for comparing two reports." |
| `account_api.py`, `auth.py` | "User accounts. Passwords are never stored, only a scrypt hash." |
| `records_api.py`, `db.py` | "Saves results in a Postgres database (Neon) so families can track a parent's tests over time. We save only test names, values and dates, never the photo." |
| `envfile.py` | "Reads secret keys from a `.env` file that is not in the repository." |
| `tts.py`, `speech_api.py` | "The Egyptian Arabic voice. We send only the text script to Google Gemini, never the photo or a name." |
| `speech_text.py`, `speech_chunks.py` | "Prepare the text for speaking, e.g. say numbers and units correctly, and split it into parts so the voice starts quickly." |
| `data/explanations_ar.json`, `marker_info.json`, `narration_ar.json`, `speech_lexicon_ar.json` | "Our own Arabic and English writing: what each test is, what low or high means, and how words are pronounced. Mohamed's code uses them." |
| `requirements.txt` | "Every Python package with its exact version, so anyone can reinstall the project." |

---

## 4. The `web/` folder, and what to tell the TA

> "This is the original Python code. To put the app online for free, without one of our laptops running it, we asked Claude to convert it to JavaScript with a React website. Each Python file has a JavaScript twin with the same name and the same functions, for example `python/backend/preprocess.py` → `web/src/engine/preprocess.js`. It uses OpenCV.js and Tesseract.js, the same libraries compiled for the browser, so the photo is processed on the user's phone and never uploaded."

If asked about accuracy: on the same 30 reports both versions find 98.4% of values. Python reads 95.8% exactly; the website 85.3%, or 92.7% once the user accepts its decimal-point suggestions. Unsure values are never rated until the user confirms them. Details: `python/analysis/EVALUATION.md`.

---

## Quick summary

| Member | Files | Presents |
|---|---|---|
| Rwan | `ocr.py`, `results.py` | Problem statement |
| Darine | `02_ocr_analysis.ipynb`, `DATA_ANALYSIS.md` | Data analysis & visualization |
| Ramez | `01_data_engineering.ipynb`, `make_synthetic.py`, `fake_values.py`, `phone_effects.py`, `markers.json`, `panels.json`, `DATA_COLLECTION.md` | Data collection |
| Abdelrahman | `quality.py`, `preprocess.py` | Target audience |
| Mohamed | `names.py`, `parser.py`, `units.py`, `panels.py`, `rules.py`, `explain.py`, `quick.py`, `compare.py`, `narration.py` | Actionable outcomes |
| Whole team | `pipeline.py`, `loaders.py`, `main.py`, `report_api.py`, `account_api.py`, `auth.py`, `records_api.py`, `db.py`, `envfile.py`, `tts.py`, `speech_*.py`, Arabic JSON files | — |
