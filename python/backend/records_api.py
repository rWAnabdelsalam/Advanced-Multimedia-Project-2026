"""Profiles (me, mum, dad... as many as you like) and the results saved in them.
  POST /profiles {name}    DELETE /profiles/{id}
  POST /profiles/{id}/records {taken_at, sex, markers} -> save      GET /profiles/{id}/records
  DELETE /records/{id}"""
import json
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

import auth
from db import connect, full
router = APIRouter()
KEEP = ("marker", "panel", "name_ar", "name_en", "value", "unit", "unit_read", "range", "status", "near_edge")


class Name(BaseModel):
    name: str = Field(min_length=1, max_length=40)


class Record(BaseModel):
    taken_at: str | None = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    sex: str | None = None
    markers: list[dict] = Field(max_length=80)


def own_profile(conn, profile_id, account):
    """Input: connection, profile id, account id. Output: the profile row, or 404 if it is not theirs."""
    row = conn.execute("SELECT * FROM profiles WHERE id=? AND account_id=?", (profile_id, account)).fetchone()
    if not row:
        raise HTTPException(404, "Profile not found.")
    return row


@router.post("/profiles")
def add_profile(body: Name, account: int = Depends(auth.current_account)):
    """Input: a name (mum, dad...). Output: the new profile. No limit on how many."""
    with connect() as conn:
        cur = conn.execute("INSERT INTO profiles (account_id, name) VALUES (?,?)", (account, body.name.strip()))
    return {"id": cur.lastrowid, "name": body.name.strip(), "records": 0}


@router.delete("/profiles/{profile_id}")
def delete_profile(profile_id: int, account: int = Depends(auth.current_account)):
    """Deletes a profile and every result saved in it (permanent)."""
    with connect() as conn:
        own_profile(conn, profile_id, account)
        conn.execute("DELETE FROM records WHERE profile_id=?", (profile_id,))
        conn.execute("DELETE FROM profiles WHERE id=?", (profile_id,))
    return {"ok": True}


@router.post("/profiles/{profile_id}/records")
def save_record(profile_id: int, body: Record, account: int = Depends(auth.current_account)):
    """Input: report date, sex and the markers. Output: record id. Only the listed number fields are
    kept; the photo is never part of the request."""
    if full():
        raise HTTPException(507, "Storage is full. Delete old results to save new ones.")
    markers = [{k: m[k] for k in KEEP if k in m} for m in body.markers]
    with connect() as conn:
        own_profile(conn, profile_id, account)
        cur = conn.execute("INSERT INTO records (profile_id, taken_at, sex, data) VALUES (?,?,?,?)",
                           (profile_id, body.taken_at or date.today().isoformat(), body.sex, json.dumps(markers)))
    return {"id": cur.lastrowid}


@router.get("/profiles/{profile_id}/records")
def list_records(profile_id: int, account: int = Depends(auth.current_account)):
    """Output: the profile's saved results, oldest first (ready for charts)."""
    with connect() as conn:
        own_profile(conn, profile_id, account)
        rows = conn.execute("SELECT * FROM records WHERE profile_id=? ORDER BY taken_at, id", (profile_id,)).fetchall()
    return [{"id": r["id"], "taken_at": r["taken_at"], "sex": r["sex"], "markers": json.loads(r["data"])} for r in rows]


@router.delete("/records/{record_id}")
def delete_record(record_id: int, account: int = Depends(auth.current_account)):
    """Deletes one saved result, if it belongs to this account."""
    with connect() as conn:
        conn.execute("DELETE FROM records WHERE id=? AND profile_id IN (SELECT id FROM profiles WHERE account_id=?)",
                     (record_id, account))
    return {"ok": True}
