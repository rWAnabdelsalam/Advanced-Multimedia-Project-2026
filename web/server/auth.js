// JavaScript version of python/backend/auth.py and account_api.py.
// Passwords are never stored: only a salted scrypt hash (same settings as Python, so old accounts work).
// A login gives the browser a random token; the server keeps only the token's SHA-256.
import { scryptSync, randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { HttpError } from "./http.js";

const SESSION_DAYS = 30;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Input: password and salt bytes. Output: 64-byte scrypt hash (slow on purpose, to resist guessing).
const hashPassword = (password, salt) => scryptSync(password, salt, 64, { N: 2 ** 14, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const bytes = (value) => Buffer.from(typeof value === "string" ? value.replace(/^\\x/, "") : value, typeof value === "string" ? "hex" : undefined);

// Input: request body. Output: {email, password}, checked like the Python Login model (422 if wrong).
function checkLogin(body) {
  const email = String(body.email || "").toLowerCase();
  const password = String(body.password || "");
  if (email.length < 5 || email.length > 120 || !EMAIL.test(email) || password.length < 8 || password.length > 200)
    throw new HttpError(422, []);
  return { email, password };
}

// Input: query and account id. Output: a fresh random token (the browser keeps it).
async function newSession(query, accountId) {
  const token = randomBytes(32).toString("base64url");
  await query("INSERT INTO sessions VALUES ($1, $2, $3)", [sha256(token), accountId, Date.now() / 1000]);
  return token;
}

// POST /account/register {email, password} -> {token, email}. Also creates the first profile "أنا".
export async function register(query, body) {
  const { email, password } = checkLogin(body);
  const salt = randomBytes(16);
  let row;
  try {
    [row] = await query("INSERT INTO accounts (email, salt, pw_hash) VALUES ($1, $2, $3) RETURNING id",
      [email, salt, hashPassword(password, salt)]);
  } catch {
    throw new HttpError(409, "This email already has an account.");
  }
  await query("INSERT INTO profiles (account_id, name) VALUES ($1, $2)", [row.id, "أنا"]);
  return { token: await newSession(query, row.id), email };
}

// POST /account/login {email, password} -> {token, email}. 401 if they do not match.
export async function login(query, body) {
  const { email, password } = checkLogin(body);
  const [row] = await query("SELECT * FROM accounts WHERE email = $1", [email]);
  if (!row || !timingSafeEqual(bytes(row.pw_hash), hashPassword(password, bytes(row.salt))))
    throw new HttpError(401, "Wrong email or password.");
  return { token: await newSession(query, row.id), email };
}

// Input: the request. Output: the signed-in account id. 401 for guests or expired sessions.
export async function currentAccount(query, request) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer /, "").trim();
  const [row] = await query("SELECT * FROM sessions WHERE token_hash = $1", [sha256(token)]);
  if (!row || Date.now() / 1000 - row.created > SESSION_DAYS * 86400) throw new HttpError(401, "Please sign in.");
  return row.account_id;
}

// DELETE /account -> deletes the signed-in account and everything saved in it (permanent).
export async function deleteAccount(query, account) {
  await query("DELETE FROM records WHERE profile_id IN (SELECT id FROM profiles WHERE account_id = $1)", [account]);
  await query("DELETE FROM profiles WHERE account_id = $1", [account]);
  await query("DELETE FROM sessions WHERE account_id = $1", [account]);
  await query("DELETE FROM accounts WHERE id = $1", [account]);
  return { deleted: true };
}
