"""Egyptian Arabic voice: Google's Gemini speech model (cloud; nothing runs on this computer).

Only the spoken script is sent (test names, values, fixed texts), never a name or a photo.
Keys come from .env: GEMINI_API_KEYS=key1,key2 . A key that is out of quota is rested for one hour.
Audio is cached in memory only (never on disk), keyed by a SHA-256 hash of the text.
"""
import base64
import hashlib
import io
import json
import os
import threading
import time
import urllib.error
import urllib.request
import wave
from collections import OrderedDict

MODEL = "gemini-2.5-flash-preview-tts"
VOICES = {"female": "Kore", "male": "Charon"}
STYLE = "Read warmly in Egyptian Arabic: "  # kept short: every word of the prompt counts toward the quota
CACHE_MAX = 200  # audio chunks kept in memory
_cache = OrderedDict()
_lock = threading.Lock()
_spent = {}  # key -> when Google last refused it


def keys():
    """Output: the Google AI Studio keys from .env (comma-separated)."""
    return [k.strip() for k in os.getenv("GEMINI_API_KEYS", "").split(",") if k.strip()]


def ask_gemini(text, voice):
    """Input: one chunk and 'female'/'male'. Output: WAV bytes.
    Gemini returns raw 24 kHz 16-bit mono audio, so we wrap it in a WAV header ourselves."""
    body = {"contents": [{"parts": [{"text": STYLE + text}]}],
            "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {
                "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICES[voice]}}}}}
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
    usable = [k for k in keys() if time.time() - _spent.get(k, 0) > 3600] or keys()
    if not usable:
        raise RuntimeError("No GEMINI_API_KEYS in .env")
    for i, key in enumerate(usable):
        request = urllib.request.Request(url, json.dumps(body).encode(), method="POST",
                                         headers={"x-goog-api-key": key, "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                reply = json.loads(response.read())
            break
        except urllib.error.HTTPError as error:
            if error.code in (401, 403, 429):  # out of quota or key refused: rest it, try the next key
                _spent[key] = time.time()
            if error.code not in (401, 403, 429) or i == len(usable) - 1:
                raise
    pcm = base64.b64decode(reply["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(24000)
        wav.writeframes(pcm)
    return buffer.getvalue()


def synthesize(chunk, voice="female"):
    """Input: one speakable chunk and 'female'/'male'. Output: WAV bytes (from the cache if we said it before)."""
    voice = voice if voice in VOICES else "female"
    key = hashlib.sha256(f"{voice}|{chunk}".encode()).hexdigest()
    with _lock:
        if key in _cache:
            _cache.move_to_end(key)
            return _cache[key]
    audio = ask_gemini(chunk, voice)
    with _lock:
        _cache[key] = audio
        if len(_cache) > CACHE_MAX:
            _cache.popitem(last=False)  # forget the oldest chunk
    return audio
