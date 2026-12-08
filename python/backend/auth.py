"""Passwords and login sessions. Passwords are never stored: only a salted scrypt hash.
A login gives the browser a random token; the server keeps only the token's SHA-256."""
import hashlib
import hmac
import os
import secrets
import time

from fastapi import Header, HTTPException

from db import connect

SESSION_DAYS = 30


def hash_password(password, salt):
    """Input: password text and random salt. Output: scrypt hash bytes (slow on purpose, to resist guessing)."""
    return hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)


def new_session(conn, account_id):
    """Input: db connection and account id. Output: a fresh random token (the browser keeps it)."""
    token = secrets.token_urlsafe(32)
    conn.execute("INSERT INTO sessions VALUES (?,?,?)", (hashlib.sha256(token.encode()).hexdigest(), account_id, time.time()))
    return token


def register(email, password):
    """Input: email and password. Output: (account id, token). Raises 409 if the email exists."""
    salt = os.urandom(16)
    with connect() as conn:
        try:
            cur = conn.execute("INSERT INTO accounts (email, salt, pw_hash) VALUES (?,?,?)",
                               (email, salt, hash_password(password, salt)))
        except Exception:
            raise HTTPException(409, "This email already has an account.")
        conn.execute("INSERT INTO profiles (account_id, name) VALUES (?,?)", (cur.lastrowid, "أنا"))
        return cur.lastrowid, new_session(conn, cur.lastrowid)


def login(email, password):
    """Input: email and password. Output: (account id, token). Raises 401 if they do not match."""
    with connect() as conn:
        row = conn.execute("SELECT * FROM accounts WHERE email=?", (email,)).fetchone()
        if not row or not hmac.compare_digest(row["pw_hash"], hash_password(password, row["salt"])):
            raise HTTPException(401, "Wrong email or password.")
        return row["id"], new_session(conn, row["id"])


def current_account(authorization: str = Header(None)):
    """FastAPI dependency. Input: 'Authorization: Bearer <token>' header. Output: the account id.
    Raises 401 for guests or expired sessions; guests simply never call these endpoints."""
    token = (authorization or "").removeprefix("Bearer ").strip()
    with connect() as conn:
        row = conn.execute("SELECT * FROM sessions WHERE token_hash=?", (hashlib.sha256(token.encode()).hexdigest(),)).fetchone()
    if not row or time.time() - row["created"] > SESSION_DAYS * 86400:
        raise HTTPException(401, "Please sign in.")
    return row["account_id"]
