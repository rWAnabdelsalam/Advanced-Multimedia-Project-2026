// Cloudflare Pages Function: every /api/... request lands here and is sent to the right handler
// in web/server/ (the JavaScript versions of the Python API files). Same routes as the FastAPI app.
import { connect } from "../../server/db.js";
import { currentAccount, deleteAccount, login, register } from "../../server/auth.js";
import { addProfile, deleteProfile, deleteRecord, listRecords, me, saveRecord } from "../../server/records.js";
import { speak } from "../../server/speech.js";
import { HttpError, json } from "../../server/http.js";

export async function onRequest({ request, env, params }) {
  const parts = params.path || [];
  const route = `${request.method} /${parts.map((p) => (/^\d+$/.test(p) ? ":id" : p)).join("/")}`;
  const id = Number(parts.find((p) => /^\d+$/.test(p)));
  const body = request.method === "POST" ? await request.json().catch(() => ({})) : {};
  try {
    if (route === "GET /health") return json({ status: "ok" });
    if (route === "POST /speak") return await speak(env, body);
    const query = await connect(env);
    if (route === "POST /account/register") return json(await register(query, body));
    if (route === "POST /account/login") return json(await login(query, body));
    const account = await currentAccount(query, request); // everything below needs a signed-in user
    if (route === "GET /account/me") return json(await me(query, account));
    if (route === "DELETE /account") return json(await deleteAccount(query, account));
    if (route === "POST /profiles") return json(await addProfile(query, account, body));
    if (route === "DELETE /profiles/:id") return json(await deleteProfile(query, account, id));
    if (route === "POST /profiles/:id/records") return json(await saveRecord(query, account, id, body));
    if (route === "GET /profiles/:id/records") return json(await listRecords(query, account, id));
    if (route === "DELETE /records/:id") return json(await deleteRecord(query, account, id));
    return json({ detail: "Not Found" }, 404);
  } catch (error) {
    if (error instanceof HttpError) return json({ detail: error.detail }, error.status);
    console.error(error);
    return json({ detail: "Server error. Please try again." }, 500);
  }
}
