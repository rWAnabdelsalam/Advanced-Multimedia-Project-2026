import { tr } from "./i18n.js";

import { analyze, recheck as recheckResult } from "./engine/pipeline.js";
import { compare } from "./engine/compare.js";

// The report is read INSIDE the browser by src/engine/ (the JavaScript version of python/backend/),
// so the photo never leaves the device. Only accounts, saved results and the voice use the server
// (Cloudflare Pages Functions in web/functions/).

// Input: the photo File, optional sex ("male" / "female" / "") and onStage(name) for the loading steps.
// Output: the analysis result.
export async function analyzeReport(file, sex, onStage) {
  if (file.size > 15 * 1024 * 1024) throw new Error(tr("The image is larger than 15 MB.", "الصورة أكبر من 15 ميجا."));
  try {
    return await analyze(file, sex || null, { onStage });
  } catch (e) {
    console.error(e);
    throw new Error(tr("We could not read this photo. Please try another one.", "مقدرناش نقرا الصورة دي. جرّب صورة تانية."));
  }
}

// ---- Accounts, saved results and extra tools. Guests simply have no token. ----
export const session = {
  email: () => localStorage.getItem("lablingo_email"),
  token: () => localStorage.getItem("lablingo_token"),
  set: (email, token) => { localStorage.setItem("lablingo_email", email); localStorage.setItem("lablingo_token", token); },
  clear: () => { localStorage.removeItem("lablingo_email"); localStorage.removeItem("lablingo_token"); },
};

// Input: path, HTTP method, optional JSON body. Output: the JSON answer, or an Error with a readable message.
async function call(path, method = "GET", body) {
  const headers = { "Content-Type": "application/json" };
  if (session.token()) headers.Authorization = `Bearer ${session.token()}`;
  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body && JSON.stringify(body) });
  } catch {
    throw new Error(tr("Cannot reach the Lab Fahmi server. Please try again later.", "مش قادرين نوصل لسيرفر لاب فاهمي. جرّب تاني بعد شوية."));
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && session.token()) { // expired login: go back to guest everywhere
      session.clear();
      window.dispatchEvent(new Event("lablingo-signout"));
    }
    throw new Error(typeof data.detail === "string" ? data.detail : tr("Please check what you typed (password: 8+ characters).", "راجع اللي كتبته (الباسورد 8 حروف أو أكتر)."));
  }
  return data;
}

export const recheck = async (r) => recheckResult(r);
export const compareReports = async (previous, current) => compare(previous, current);
export const authenticate = (mode, email, password) => call(`/account/${mode}`, "POST", { email, password });
export const getProfiles = () => call("/account/me");
export const deleteAccount = () => call("/account", "DELETE");
export const addProfile = (name) => call("/profiles", "POST", { name });
export const removeProfile = (id) => call(`/profiles/${id}`, "DELETE");
export const saveRecord = (id, body) => call(`/profiles/${id}/records`, "POST", body);
export const getRecords = (id) => call(`/profiles/${id}/records`);
export const removeRecord = (id) => call(`/records/${id}`, "DELETE");
