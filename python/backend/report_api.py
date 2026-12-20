"""Endpoints that work on results already read:
  POST /recheck  {sex, panels, unknown}   -> results again, after the user confirmed a value
  POST /compare  {previous: [...], current: [...]} -> side-by-side comparison of two reports
Nothing is stored: the data comes in, the answer goes out."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from compare import compare
from loaders import MARKERS
from results import finish

router = APIRouter()


class Recheck(BaseModel):
    sex: str | None = None
    panels: list[dict]
    unknown: list[dict] = []


class Compare(BaseModel):
    previous: list[dict]
    current: list[dict]


@router.post("/recheck")
def recheck(body: Recheck):
    """Input: the panels as the screen holds them (values may have been confirmed by the user).
    Output: panels, summary and questions recalculated with the same rules as the first analysis."""
    known = [m for p in body.panels for m in p["markers"]]
    for m in known:
        if m.get("marker") not in MARKERS or not isinstance(m.get("value"), (int, float)):
            raise HTTPException(400, "Unknown test or value.")
        if m.get("confirmed"):
            m["decimal_fixed"] = False
    return finish(known, body.unknown, body.sex, [p["id"] for p in body.panels])


@router.post("/compare")
def compare_endpoint(body: Compare):
    """Input: the markers of an older and a newer report. Output: rows and a short Arabic explanation."""
    return compare(body.previous, body.current)
