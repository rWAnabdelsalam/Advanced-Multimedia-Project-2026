# Lab Fahmi — افهم نتائج تحاليلك

**Understand your blood test.** Take a photo of your lab report: Lab Fahmi extracts the blood test values, asks you to verify any number it is unsure about, tells you if each is low, normal or high, and explains each result in simple Egyptian Arabic, with a voice.

**Live:** https://labfahmi.pages.dev · **Stack:** OpenCV · Tesseract OCR · Python · pandas · React · Cloudflare Pages · Neon Postgres · Gemini TTS

Designed and built end to end by [Rwan](https://github.com/rWAnabdelsalam), from the idea and data to the deployed product. AI-assisted development with [Claude Code](https://claude.com/claude-code).

### Highlights

* **Computer vision + OCR pipeline:** quality check, OpenCV cleaning (denoise, deskew, CLAHE, adaptive threshold) and Tesseract (LSTM) reading, lifting values found from **35.6% to 98.4%**.
* **Runs fully in the browser:** OpenCV.js + Tesseract.js, so the photo never leaves the phone.
* **Safety by design:** low-confidence readings are confirmed by the user before rating; likely lost decimal points are suggested, never auto-applied; dangerous values trigger a "contact your doctor today" alert.
* **Measured, not assumed:** 382 values on 30 synthetic reports with known answers, data engineering and analysis notebooks, regression tests.
* **Accessible for older users:** Arabic RTL, colour plus words, plain-language explanations and an Egyptian Arabic voice.
* **Full product:** accounts, saved results per family member, trend charts, doctor summary and PDF export.

## Problem statement

Egyptian patients get their blood test results as a printed sheet full of English abbreviations (ALT, SGPT, HbA1c, MCHC...), numbers and reference ranges. Most people, especially older people, cannot tell what each test is, whether their number is fine, or what to ask their doctor. They wait days for the next appointment, or search online and get scared. The data shows why it is hard: a table of **42 common tests** has **163 different printed names** (3.9 per test), and **19%** of the tests have different normal ranges for men and women.

Lab Fahmi reads the photo and explains every result in Egyptian Arabic, with a calm voice, and always points the user back to their doctor. It does not diagnose and never suggests medicine.

## How it works

```
photo ─► quality check ─► OpenCV cleaning ─► Tesseract OCR ─► parse names & numbers ─► rules (low/normal/high) ─► Arabic text + voice
```

1. **Image processing:** gray → resize → remove grain → straighten → boost contrast → black & white.
2. **OCR:** Tesseract reads each line with its confidence; low-confidence values are shown as "please check".
3. **Parsing:** match each printed name to one of 42 tests (handles spellings and OCR mistakes), read the number and unit.
4. **Rules:** pick the right range (male/female), classify, catch impossible values (lost decimal point).
5. **Explanation:** what the test is, what the result means, questions for the doctor, and an Egyptian Arabic voice (Google Gemini).

Accuracy on 30 test reports (382 values): **98.4% of values found, 95.8% exactly right** with image cleaning, versus 35.6% / 29.6% without it. See [python/analysis/DATA_ANALYSIS.md](python/analysis/DATA_ANALYSIS.md).

## What is in this repository

| Folder | What it is |
|---|---|
| [`python/`](python) | **The original prototype** in Python: image processing, OCR, parsing, rules, the FastAPI server, the data and the analysis notebooks. |
| [`python/data/`](python/data) | Test table (`markers.json`), Arabic texts, synthetic report generator and the 30 synthetic reports. See [DATA_COLLECTION.md](python/data/DATA_COLLECTION.md). |
| [`python/analysis/`](python/analysis) | `01_data_engineering.ipynb` (data collection and cleaning) and `02_ocr_analysis.ipynb` (accuracy analysis and charts). |
| [`web/`](web) | **The production web app.** The Python pipeline ported to JavaScript (AI-assisted) so everything runs in the browser: the React website, the same pipeline in `web/src/engine/` (same file and function names as `python/backend/`), and small server functions in `web/server/` for accounts and the voice. |

### Why two versions?

The Python version needs Tesseract and OpenCV installed on a computer, so the first website only worked while a laptop served it. To ship it for free, each Python file was ported to JavaScript with the help of Claude Code:

* **OpenCV.js** and **Tesseract.js** are the same libraries compiled to run inside the browser, so the photo is processed **on the user's phone** and is never uploaded.
* **Cloudflare Pages** hosts the website and runs the small server part (accounts, saved results in a Neon Postgres database, the Gemini voice).

One honest difference: OpenCV.js does not include the `fastNlMeansDenoising` filter used in `python/backend/preprocess.py`. The online version uses a median + bilateral filter and then deletes tiny ink specks after the threshold (`removeSpecks` in `web/src/engine/preprocess.js`). Both were measured on the same 30 reports (382 values); full table in [EVALUATION.md](python/analysis/EVALUATION.md):

| Version | Found | Read exactly | Exact after accepting decimal suggestion | Wrong shown without warning | Seconds / report |
|---|---|---|---|---|---|
| Original Python (OpenCV + Tesseract 5) | 98.4% | 95.8% | 95.8% | 4 | 1.1 |
| Online JavaScript (OpenCV.js + Tesseract.js) | 98.4% | 85.3% | 92.7% | 5 | 1.7 |

Tesseract.js loses the decimal point more often (46 values). The website never changes a number itself: it keeps what it read, suggests the corrected value and does not rate it until the user confirms. Run it yourself: `cd web && npm run eval` then `python python/analysis/compare_versions.py`. Tests: `cd web && npm test`.

## Run the original Python version

Needs Python 3.11 and the Tesseract program (`brew install tesseract` on macOS, `sudo apt install tesseract-ocr` on Ubuntu).

```bash
cd python
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env            # then fill in your own keys (optional: accounts and voice)
cd backend && uvicorn main:app --port 8000
```

Then send a photo: `curl -F image=@../data/synthetic/report_01.jpg http://127.0.0.1:8000/analyze`

Notebooks:

```bash
cd python/analysis
jupyter nbconvert --to notebook --execute --inplace 01_data_engineering.ipynb
jupyter nbconvert --to notebook --execute --inplace 02_ocr_analysis.ipynb
```

## Run the online version locally

Needs Node.js 20+.

```bash
cd web
npm install
cp ../.env.example .dev.vars      # fill in DATABASE_URL and GEMINI_API_KEYS
npm run build
npx wrangler pages dev dist --port 8790    # website + server functions
```

Deploy: `npx wrangler pages deploy dist --project-name labfahmi` (secrets are set once with `npx wrangler pages secret put DATABASE_URL` and `GEMINI_API_KEYS`).

## Privacy and safety

* The photo never leaves the device in the online version; no images are stored anywhere.
* Only the spoken script (test names and values, no name) is sent to Google for the voice.
* Passwords are hashed with scrypt. Saved results keep only test names, values and dates.
* Lab Fahmi explains, it does not diagnose. Every screen tells the user to review the results with their doctor.

## Data credits

Real report layouts studied from *Clinical Laboratory Test Reports* (Abdelmaksoud, Gadallah, Asad), Mendeley Data, 2022, [doi:10.17632/bygfmk4rx9.2](https://doi.org/10.17632/bygfmk4rx9.2), CC BY 4.0. Reference ranges: MedlinePlus, Mayo Clinic Laboratories, ADA, NCEP ATP III, Endocrine Society (full list in [DATA_COLLECTION.md](python/data/DATA_COLLECTION.md)).
