"""Speech endpoints (added to the app in main.py).

  POST /speak/prepare  {"text": script} -> {"engine": "gemini", "chunks": [...]}
  POST /speak          {"text": chunk}  -> WAV audio for one chunk (503 = voice unavailable, the site shows a message)
"""
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel

import speech_chunks
import tts

router = APIRouter()


class SpeechText(BaseModel):
    text: str
    voice: str = "female"  # or "male"


@router.post("/speak/prepare")
def prepare(body: SpeechText):
    """Input: the Arabic results script. Output: the speakable chunks.
    Only 2 requests per summary (Google's free tier counts requests per day):
    a short first part so speech starts soon, then everything else in one request."""
    if len(body.text) > 20000:
        raise HTTPException(413, "Text is too long.")
    return {"engine": "gemini", "chunks": speech_chunks.plan(body.text, first=400, rest=4000)}


@router.post("/speak")
def speak(body: SpeechText):
    """Input: one chunk from /speak/prepare. Output: WAV audio (not stored by the browser cache)."""
    if not body.text.strip() or len(body.text) > 4000:
        raise HTTPException(413, "Send one short chunk at a time.")
    try:
        audio = tts.synthesize(body.text, body.voice)
    except Exception as error:  # no key, quota, no internet
        raise HTTPException(503, f"Server voice unavailable: {error}")
    return Response(audio, media_type="audio/wav", headers={"Cache-Control": "no-store"})
