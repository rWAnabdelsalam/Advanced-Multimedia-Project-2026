"""Lab Fahmi web API (FastAPI).

Run from the backend folder:  uvicorn main:app --reload --port 8001
  GET  /health   -> {"status": "ok"}
  POST /analyze  -> upload a photo (form field 'image', optional 'sex'), get JSON results back
  POST /speak/prepare, POST /speak -> Egyptian Arabic audio of the results (see speech_api.py)
"""
import base64

import cv2
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from envfile import load_env

load_env()  # read API keys from .env before the speech module starts

from pipeline import analyze, decode  # noqa: E402
from account_api import router as account_router  # noqa: E402
from records_api import router as records_router  # noqa: E402
from report_api import router as report_router  # noqa: E402
from speech_api import router as speech_router  # noqa: E402

MAX_BYTES = 15 * 1024 * 1024  # 15 MB is plenty for a phone photo
DISCLAIMER_EN = ("This is a simple explanation of your numbers, not a diagnosis. "
                 "Please review your results with your doctor.")

app = FastAPI(title="Lab Fahmi")
app.add_middleware(  # allow the React dev server to call this API from the browser
    CORSMiddleware, allow_origins=["http://localhost:5175", "http://127.0.0.1:5175"],
    allow_methods=["*"], allow_headers=["*"])
app.include_router(speech_router)  # text-to-speech endpoints
app.include_router(report_router)  # recheck and compare
app.include_router(account_router)  # accounts
app.include_router(records_router)  # profiles and saved results


def to_data_url(img, width=700):
    """Input: image. Output: small JPEG as a data URL, so the browser can show it directly."""
    scale = width / img.shape[1]
    small = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    ok, jpg = cv2.imencode(".jpg", small, [cv2.IMWRITE_JPEG_QUALITY, 80])
    return "data:image/jpeg;base64," + base64.b64encode(jpg.tobytes()).decode()


@app.get("/health")
def health():
    """Output: a tiny JSON so the frontend (or we) can check the server is running."""
    return {"status": "ok"}


@app.post("/analyze")
async def analyze_endpoint(image: UploadFile = File(...), sex: str | None = Form(None)):
    """Input: uploaded photo and optional sex ('male'/'female'). Output: full results as JSON.
    The photo stays in memory only; nothing is saved on the server."""
    data = await image.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Image is larger than 15 MB.")
    img = decode(data)
    if img is None:
        raise HTTPException(400, "This file is not an image we can open.")
    result = analyze(img, sex if sex in ("male", "female") else None)
    stages = {"original": img, **result["stages"]}
    if "straight" in stages:  # the deskewed page: the OCR boxes are measured on it
        result["source"] = to_data_url(stages["straight"], 1100)
        result["source_size"] = list(stages["straight"].shape[1::-1])
    result["stages"] = {name: to_data_url(s) for name, s in stages.items()}
    result["disclaimer_en"] = DISCLAIMER_EN
    return result
