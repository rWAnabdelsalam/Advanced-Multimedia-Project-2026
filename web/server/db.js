// JavaScript version of python/backend/db.py, for Cloudflare Pages Functions.
// The online database (Neon PostgreSQL): accounts, profiles and saved results. Numbers only, never photos.
// DATABASE_URL is a Cloudflare secret (never in the code or the repository).
import { neon } from "@neondatabase/serverless";

const MAX_BYTES = 450 * 1024 ** 2; // Neon's free plan holds 0.5 GB: stop accepting new saves at 450 MB
const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS accounts (id SERIAL PRIMARY KEY, email TEXT UNIQUE, salt BYTEA, pw_hash BYTEA)",
  "CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, account_id INTEGER, created DOUBLE PRECISION)",
  "CREATE TABLE IF NOT EXISTS profiles (id SERIAL PRIMARY KEY, account_id INTEGER, name TEXT)",
  "CREATE TABLE IF NOT EXISTS records (id SERIAL PRIMARY KEY, profile_id INTEGER, taken_at TEXT, sex TEXT, data TEXT)",
];
let ready = false;

// Input: the function's env. Output: query(sql, params) -> rows. Creates the tables the first time.
export async function connect(env) {
  const sql = neon(env.DATABASE_URL);
  const query = (text, params = []) => sql.query(text, params);
  if (!ready) {
    for (const statement of SCHEMA) await query(statement);
    ready = true;
  }
  return query;
}

// Output: true if the database has reached MAX_BYTES (new saves are then refused).
export async function full(query) {
  const [row] = await query("SELECT pg_database_size(current_database()) AS size");
  return Number(row.size) >= MAX_BYTES;
}
