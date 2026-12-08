// JavaScript version of python/backend/records_api.py and the /account/me part of account_api.py.
// Profiles (me, mum, dad... as many as you like) and the results saved in them.
import { HttpError } from "./http.js";
import { full } from "./db.js";

const KEEP = ["marker", "panel", "name_ar", "name_en", "value", "unit", "unit_read", "range", "status", "near_edge"];

// Input: query, profile id, account id. Output: the profile row, or 404 if it is not theirs.
async function ownProfile(query, profileId, account) {
  const [row] = await query("SELECT * FROM profiles WHERE id = $1 AND account_id = $2", [profileId, account]);
  if (!row) throw new HttpError(404, "Profile not found.");
  return row;
}

// GET /account/me -> the account's profiles, each with how many results it has saved.
export async function me(query, account) {
  const rows = await query("SELECT p.id, p.name, (SELECT COUNT(*) FROM records r WHERE r.profile_id = p.id)::int AS records "
    + "FROM profiles p WHERE account_id = $1 ORDER BY p.id", [account]);
  return { profiles: rows };
}

// POST /profiles {name} -> the new profile.
export async function addProfile(query, account, body) {
  const name = String(body.name || "").trim();
  if (!name || name.length > 40) throw new HttpError(422, []);
  const [row] = await query("INSERT INTO profiles (account_id, name) VALUES ($1, $2) RETURNING id", [account, name]);
  return { id: row.id, name, records: 0 };
}

// DELETE /profiles/{id} -> deletes a profile and every result saved in it (permanent).
export async function deleteProfile(query, account, profileId) {
  await ownProfile(query, profileId, account);
  await query("DELETE FROM records WHERE profile_id = $1", [profileId]);
  await query("DELETE FROM profiles WHERE id = $1", [profileId]);
  return { ok: true };
}

// POST /profiles/{id}/records {taken_at, sex, markers} -> {id}. Only the KEEP fields are stored.
export async function saveRecord(query, account, profileId, body) {
  const markers = Array.isArray(body.markers) ? body.markers : [];
  if (markers.length > 80 || (body.taken_at && !/^\d{4}-\d{2}-\d{2}$/.test(body.taken_at))) throw new HttpError(422, []);
  if (await full(query)) throw new HttpError(507, "Storage is full. Delete old results to save new ones.");
  await ownProfile(query, profileId, account);
  const kept = markers.map((m) => Object.fromEntries(KEEP.filter((k) => k in m).map((k) => [k, m[k]])));
  const [row] = await query("INSERT INTO records (profile_id, taken_at, sex, data) VALUES ($1, $2, $3, $4) RETURNING id",
    [profileId, body.taken_at || new Date().toISOString().slice(0, 10), body.sex ?? null, JSON.stringify(kept)]);
  return { id: row.id };
}

// GET /profiles/{id}/records -> the profile's saved results, oldest first (ready for charts).
export async function listRecords(query, account, profileId) {
  await ownProfile(query, profileId, account);
  const rows = await query("SELECT * FROM records WHERE profile_id = $1 ORDER BY taken_at, id", [profileId]);
  return rows.map((r) => ({ id: r.id, taken_at: r.taken_at, sex: r.sex, markers: JSON.parse(r.data) }));
}

// DELETE /records/{id} -> deletes one saved result, if it belongs to this account.
export async function deleteRecord(query, account, recordId) {
  await query("DELETE FROM records WHERE id = $1 AND profile_id IN (SELECT id FROM profiles WHERE account_id = $2)", [recordId, account]);
  return { ok: true };
}
