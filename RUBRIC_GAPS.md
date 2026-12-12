# Lab Fahmi vs. the 12th Exam rubric: what is missing for 20/20

Checked against the current deck (23 slides), the repo and the live site, on 12 December 2026.
"Have" = already in the deck or the app. "Missing" = what a grader could take marks off for.

## Score estimate

| # | Criterion | Max | Estimate now | Main gap |
|---|---|---|---|---|
| 1 | Problem & target audience | 3 | 2.5 | No outside evidence that the problem is real; audience slide is far from the problem slide |
| 2 | Multimedia tools & architecture | 3 | 2 | No single architecture diagram showing the modalities (camera/vision, OCR, voice, UI) working together |
| 3 | Data collection | 3 | 2 | Ethics, privacy and consent are not on a slide |
| 4 | Data analysis | 4 | 3.5 | The model behind each tool is not named (Tesseract's LSTM network, Gemini speech model) |
| 5 | Data visualization | 2 | 1 | The visuals slide shows notebook charts for us, not how the user sees the results |
| 6 | Actionable outcomes & coherence | 4 | 3 | No urgent "see a doctor" alert on screen; the deck numbering doesn't follow the six rubric steps |
| — | Presentation | 2 | depends on delivery | Needs a live demo and timing |
| | **Total** | **20** | **about 14–15 + presentation** | |

---

## 1. Problem statement & target audience (3)

**Have:**
- A problem slide (language gap, anxiety, waiting).
- The "why this idea" slide: 163 printed names for 42 tests, 19% of tests with ranges that depend on sex.
- An audience slide: elderly patients first, then caregivers, people with low literacy, and doctors indirectly.

**Missing:**
- **One or two cited outside numbers** that make the bottleneck "specific and realistic". For example, a published figure on health literacy in Egypt, or how long patients wait between getting results and seeing a doctor. We have none yet; someone must find a real source. Don't invent a number.
- **The problem in one sentence, stated as a gap:** "Patients receive results days before they can ask a doctor, and cannot read them in that time." Put it in bold on the problem slide.
- **The audience slide sits far from the problem slide** (slide 10 vs slide 3). The rubric marks them together, so add one line on the problem slide naming the primary user: *older Egyptian patients and their families*.

## 2. Multimedia tools & app architecture (3)

**Have:**
- A six-step solution slide (check → clean → read → parse → rate → explain).
- The "Python → online" slide.
- Slides for each tool (OpenCV, Tesseract).

**Missing:**
- **An architecture slide that names each multimedia modality and connects them.** This is worth 2 points and is the biggest gap:

  | Modality | Input / output | Tool |
  |---|---|---|
  | Camera / image | Phone photo of the report | OpenCV (computer vision) |
  | Text recognition | Image → text lines | Tesseract OCR (LSTM neural network) |
  | Language | Text → test, value, rating | Our rules: regex + fuzzy name matching |
  | Audio | Script → Egyptian Arabic voice | Google Gemini text-to-speech |
  | Interactive UI | Cards, range bars, charts, PDF | React website, Arabic RTL |
  | Storage | Saved results over time | Postgres (Neon) |

  Draw it as one end-to-end diagram, input on the left and output on the right. That also covers the feasibility point.
- **The solution slide footer still says "Members 2 → 3 → 4 → 5".** Replace it with the names Abdelrahman → Rwan → Mohamed.

## 3. Data collection (3)

**Have:**
- Four data sources: the Mendeley reports, 30 synthetic reports, the knowledge base, our own writing.
- The code that generates the synthetic reports.

**Missing (worth 1.5 points):** an **"Ethics, privacy & data quality" panel**. Everything on it is already true of the app, so it only needs saying:
- Real reports: public dataset, CC BY 4.0, credited. We never commit or show them, because they contain patient names.
- Synthetic test data: no real people, so no consent needed, and we know every true value exactly.
- User photos are processed on the phone and never uploaded or stored.
- Only test names, values and dates are saved, and only if the user makes an account and chooses to save.
- Passwords are hashed (scrypt).
- Only the text script goes to Google for the voice, with no name and no photo.
- Data quality: the quality check rejects blurry or dark photos, and values below 70% confidence are confirmed by the user.
- The reference ranges come from published sources, but **no doctor has reviewed them yet**. Say this honestly; it reads as awareness, not weakness.

Also add the **acquisition method in one line**: "phone camera via the browser (file input / camera capture), public dataset download, and a Python generator".

## 4. Data analysis (4)

**Have:**
- The full image-processing pipeline with OpenCV function names.
- OCR, parsing and rules code.
- The pandas notebooks.
- Accuracy results.

**Missing (small, but the "Tools & Models" point asks for concrete models):**
- Say that **Tesseract 5 uses an LSTM neural network** (a deep-learning text recognizer). The speech is **Gemini 2.5 Flash TTS**.
- Name the NLP technique: **fuzzy string matching (SequenceMatcher / difflib) and regular expressions**.
- Name the analytics tools in one place: pandas, NumPy, matplotlib, seaborn, Jupyter.
- One line explaining why no model was trained: rules are traceable and safe for medical text, and we had no labelled data. Graders often ask this.
- Add the **online vs. Python accuracy** (85.3% exact, 92.7% with accepted suggestions, vs. 95.8% exact; see EVALUATION.md) on the "online" slide. It shows we measured both instead of assuming.

## 5. Data visualization (2)

**Have:**
- A visuals slide listing the 9 notebook charts and a bar chart of accuracy.
- A website slide with one result card.

**Missing (this criterion is about the *user*):** a slide mapping **metric → visual → why it doesn't overwhelm**:

| Metric | Visual in the app | Why it is easy to read |
|---|---|---|
| Value vs. normal range | Coloured range bar with a marker | See at a glance where you sit |
| Status | Colour **and** words ("Higher than normal") | Works for colour-blind users |
| Change over time | Trend line chart per test | Families follow a parent |
| Where the number came from | Highlight box on the photo | Builds trust; easy to check |
| Image cleaning | Before / after stages | Shows what the app did |
| Whole report | One summary sentence first, then tabs per group | One thing at a time |

For the clinician, mention the one-page doctor summary and the PDF export. Keep the analyst charts (Darine's) as a separate slide.

## 6. Actionable outcomes & coherence (4)

**Have:**
- A findings → decisions table.
- Retake tips, a confirm step for unsure values, decimal-point fixing.
- Doctor questions, profiles and trends.

**Missing:**
- **Escalation to a clinician.** The code already knows "critical" panic limits (`narration_ar.json` → `critical_limits`, used in `narration.py`), but **only the voice mentions them**. Nothing appears on screen. Add an on-screen red banner, "This value needs a doctor soon. Please contact your doctor today", shown when a value passes a critical limit. This is the rubric's own example ("clinician escalation") and is a small code change. *(Not done yet; ask if you want it.)*
- **Present the outcomes as actions, not features.** Rows like "result is high → app suggests 3 questions for your doctor" and "value unsure → app asks you to confirm before rating".
- **Structural completeness (1 pt):** the deck numbers its steps 1, 2, 3, 4, 5, 6, 7, 8 in a different order from the rubric's six. Add an **agenda slide** listing the rubric's six steps, and label each section with the same names:
  1 Problem & audience · 2 Tools & architecture · 3 Data collection · 4 Data analysis · 5 Data visualization · 6 Actionable outcomes.
  Keep your agreed order (problem → data first). Just make every rubric heading visible somewhere.

## Presentation (2)

- **Live demo:** take a photo of the sample report on a phone at https://labfahmi.pages.dev. Show the cleaning stages, then a card, then the Arabic voice. Have a screen recording ready as a backup in case the internet fails.
- Each member presents their own part: Rwan (problem), Darine (analysis + visuals), Ramez (data), Abdelrahman (audience + image processing), Mohamed (outcomes).
- Rehearse to the time limit. 23 slides is a lot; most code slides need only about 30 seconds each.
- Prepare answers for: "why no machine-learning model?", "how accurate is it?", "what about privacy?", "why is the online version less accurate?" (see FILES.md).

---

## Done on 12 December 2026

- Architecture / modalities slide, user-facing visualization slide, ethics & data-quality slide, agenda slide
- Every section label now uses the rubric's six step numbers
- On-screen red "contact your doctor today" alert for dangerous values (live on the site), plus a row on the outcomes slide
- Solution slide footer fixed; model names (Tesseract LSTM, Gemini 2.5 Flash TTS) are on the architecture slide

**Still open:** item 6 (a real cited statistic for the problem slide) and item 9 (rehearsal + backup demo video).

## To-do list, in priority order

1. Architecture / modalities slide (criterion 2, worth about 1 point)
2. User-facing visualization slide (criterion 5, about 1 point)
3. Ethics, privacy & data-quality panel (criterion 3, about 1 point)
4. On-screen critical-value alert in the app, plus a line in outcomes (criterion 6)
5. Agenda slide using the rubric's six headings (criterion 6)
6. One or two cited outside statistics on the problem slide (criterion 1): the team must find a real source
7. Name the models (Tesseract LSTM, Gemini TTS, difflib) on the analysis or tools slides (criterion 4)
8. Fix the "Members 2 → 3 → 4 → 5" footer on the solution slide
9. Rehearse with the live demo and a backup video
