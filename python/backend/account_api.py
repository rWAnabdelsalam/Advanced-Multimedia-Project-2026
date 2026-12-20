"""Accounts: register, login, and the list of profiles. Guests never touch these endpoints.
  POST /account/register | /account/login  {email, password} -> {token, email}
  GET  /account/me -> profiles"""
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

import auth
from db import connect

router = APIRouter()


class Login(BaseModel):
    email: str = Field(min_length=5, max_length=120, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=8, max_length=200)



@router.post("/account/register")
def register(body: Login):
    """Input: email + password (8+ characters). Output: login token."""
    return {"token": auth.register(body.email.lower(), body.password)[1], "email": body.email.lower()}


@router.post("/account/login")
def login(body: Login):
    """Input: email + password. Output: login token."""
    return {"token": auth.login(body.email.lower(), body.password)[1], "email": body.email.lower()}


@router.get("/account/me")
def me(account: int = Depends(auth.current_account)):
    """Output: the signed-in account's profiles, each with how many results it has saved."""
    with connect() as conn:
        rows = conn.execute("SELECT p.id, p.name, (SELECT COUNT(*) FROM records r WHERE r.profile_id=p.id) AS records "
                            "FROM profiles p WHERE account_id=? ORDER BY p.id", (account,)).fetchall()
    return {"profiles": [dict(r) for r in rows]}
