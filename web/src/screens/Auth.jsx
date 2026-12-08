// Sign in / create account. Only an email and a password: no verification steps, no profile questions.
import { useState } from "react";
import { authenticate, session } from "../api.js";
import { useLang } from "../i18n.js";

// Input: onDone() once signed in. Guests can skip this screen entirely.
export default function Auth({ onDone }) {
  const { t } = useLang();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    try {
      const data = await authenticate(mode, form.email, form.password);
      session.set(data.email, data.token);
      onDone();
    } catch (err) { setError(err.message); }
  }
  const input = "mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2";
  const title = mode === "login" ? t("Sign in", "ادخل بحسابك") : t("Create account", "اعمل حساب");
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 rounded-2xl border border-line bg-surface p-6">
      <h1 className="font-display text-xl font-semibold">{title}</h1>
      <p className="text-sm text-muted">{t("Optional. You can always use Lab Fahmi as a guest, but guest results are not saved.",
        "مش إجباري. تقدر تستخدم لاب فاهمي كضيف، بس نتايج الضيف مش بتتحفظ.")}</p>
      <label className="block text-sm">{t("Email", "الإيميل")}
        <input type="email" dir="ltr" required autoComplete="email" className={input} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </label>
      <label className="block text-sm">{t("Password (8+ characters)", "الباسورد (8 حروف أو أكتر)")}
        <input type="password" dir="ltr" required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} className={input}
          value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </label>
      {error && <p className="text-sm text-abnormal">{error}</p>}
      <button className="w-full rounded-xl bg-primary px-4 py-2.5 font-medium text-white">{title}</button>
      <button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }} className="text-sm text-primary underline">
        {mode === "login" ? t("New here? Create an account", "جديد هنا؟ اعمل حساب") : t("Have an account? Sign in", "عندك حساب؟ ادخل")}
      </button>
    </form>
  );
}
