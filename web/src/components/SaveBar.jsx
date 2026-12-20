// Lets a signed-in user save this result to a profile (me, mum...). Guests see a gentle invitation instead.
// Only numbers and analysis are saved; the photo is never uploaded to the account.
import { useEffect, useState } from "react";
import { getProfiles, saveRecord, session } from "../api.js";
import { useLang } from "../i18n.js";

// Input: the backend result and onSignIn() to open the sign-in screen.
export default function SaveBar({ result, onSignIn }) {
  const { t } = useLang();
  const [profiles, setProfiles] = useState([]);
  const [profile, setProfile] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [state, setState] = useState("");
  const [signedIn, setSignedIn] = useState(Boolean(session.token()));

  useEffect(() => {
    const out = () => setSignedIn(false);
    window.addEventListener("lablingo-signout", out);
    return () => window.removeEventListener("lablingo-signout", out);
  }, []);

  useEffect(() => {
    if (signedIn) getProfiles().then((d) => { setProfiles(d.profiles); setProfile(d.profiles[0]?.id ?? ""); }).catch(() => {});
  }, [signedIn]);

  async function save() {
    setState("saving");
    try {
      await saveRecord(profile, { taken_at: date, sex: result.sex, markers: result.panels.flatMap((p) => p.markers) });
      setState("saved");
    } catch (e) { setState(e.message); }
  }

  if (!signedIn) {
    return (
      <p className="mt-4 text-sm text-muted">
        {t("You are using Lab Fahmi as a guest, so nothing is saved. ", "بتستخدم التطبيق كضيف، ومفيش حاجة بتتحفظ. ")}<button onClick={onSignIn} className="font-medium text-primary underline">{t("Sign in", "ادخل بحسابك")}</button>{t(" to save this result and follow it over time.", " عشان تحفظ النتيجة وتتابعها مع الوقت.")}
      </p>
    );
  }
  const field = "rounded-lg border border-line bg-surface px-2 py-1.5 text-sm";
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted">{t("Save this result for", "احفظ النتيجة لـ")}</span>
      <select value={profile} onChange={(e) => { setProfile(e.target.value); setState(""); }} className={field}>
        {profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <input type="date" dir="ltr" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => { setDate(e.target.value); setState(""); }} className={field} />
      <button onClick={save} disabled={!profile || state === "saving" || state === "saved"} className="rounded-lg bg-primary px-3 py-1.5 text-white disabled:opacity-50">
        {state === "saved" ? t("Saved ✓", "اتحفظت ✓") : t("Save", "احفظ")}
      </button>
      {state && !["saving", "saved"].includes(state) && <span className="text-abnormal">{state}</span>}
    </div>
  );
}
