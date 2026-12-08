"""Split a long spoken script into short chunks, so long explanations never get cut off.

Each chunk is generated (and played) on its own: the first one starts quickly, and no single
request is long enough to hit a time or length limit in any speech engine.
"""
import re

from speech_text import to_speech

MAX_CHARS = 180  # about 10-12 seconds of speech per chunk
SENTENCE_END = re.compile(r"(?<=[.!?؟])\s+")
CLAUSE_END = re.compile(r"(?<=[،,])\s+")


def pieces(sentence, MAX_CHARS=MAX_CHARS):
    """Input: one sentence and a size limit. Output: parts no longer than it, cut at commas, then spaces."""
    if len(sentence) <= MAX_CHARS:
        return [sentence]
    parts, buf = [], ""
    for word in CLAUSE_END.split(sentence) if "،" in sentence else sentence.split():
        if buf and len(buf) + len(word) + 1 > MAX_CHARS:
            parts.append(buf)
            buf = word
        else:
            buf = f"{buf} {word}".strip()
    return parts + ([buf] if buf else [])


def plan(script, first=MAX_CHARS, rest=MAX_CHARS):
    """Input: display-style Arabic script, size of the first chunk and of the others.
    Output: list of speakable chunks, in order. A short first chunk starts playing quickly;
    bigger later chunks mean fewer requests to the voice service (free tiers limit requests)."""
    chunks, buf = [], ""
    for sentence in SENTENCE_END.split(script.strip()):
        for part in pieces(to_speech(sentence), rest):
            if buf and len(buf) + len(part) + 1 > (rest if chunks else first):
                chunks.append(buf)
                buf = part
            else:
                buf = f"{buf} {part}".strip()
    return chunks + ([buf] if buf else [])
