"""The online database (Neon PostgreSQL) for accounts, profiles and saved results.
Nothing is stored on this computer. We store numbers and analysis only: never photos or OCR text.
The connection string is DATABASE_URL in .env (never committed, never printed)."""
import os
from contextlib import contextmanager

import psycopg
from psycopg.rows import dict_row

MAX_BYTES = 450 * 1024**2  # Neon's free plan holds 0.5 GB: stop accepting new saves at 450 MB
SCHEMA = """
CREATE TABLE IF NOT EXISTS accounts (id SERIAL PRIMARY KEY, email TEXT UNIQUE, salt BYTEA, pw_hash BYTEA);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, account_id INTEGER, created DOUBLE PRECISION);
CREATE TABLE IF NOT EXISTS profiles (id SERIAL PRIMARY KEY, account_id INTEGER, name TEXT);
CREATE TABLE IF NOT EXISTS records (id SERIAL PRIMARY KEY, profile_id INTEGER, taken_at TEXT, sex TEXT, data TEXT);
"""
_ready = False


class Result:
    """What execute() gives back: the rows (fetchone / fetchall) and, after an INSERT, lastrowid."""

    def __init__(self, cur, lastrowid):
        self.cur, self.lastrowid = cur, lastrowid
        self.fetchone, self.fetchall = cur.fetchone, cur.fetchall


class Connection:
    """A thin wrapper so the rest of the code can write '?' placeholders (like SQLite).
    For an INSERT, the new row's id is available as cursor.lastrowid."""

    def __init__(self, conn):
        self.conn = conn

    def execute(self, sql, params=()):
        """Input: SQL with '?' placeholders and its values. Output: a cursor (rows are dicts)."""
        insert = sql.lstrip().upper().startswith("INSERT INTO") and "sessions" not in sql
        cur = self.conn.execute(sql.replace("?", "%s") + (" RETURNING id" if insert else ""), params)
        return Result(cur, cur.fetchone()["id"] if insert else None)


@contextmanager
def connect():
    """Output: a database connection that commits when the block ends (or rolls back on error)."""
    global _ready
    if not _ready:  # create the tables once, in their own transaction
        with psycopg.connect(os.environ["DATABASE_URL"], autocommit=True) as setup:
            setup.execute(SCHEMA)
        _ready = True
    with psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row) as conn:
        yield Connection(conn)


def full():
    """Output: True if the database has reached MAX_BYTES (new saves are then refused)."""
    with connect() as conn:
        size = conn.execute("SELECT pg_database_size(current_database()) AS size").fetchone()["size"]
    return size >= MAX_BYTES
