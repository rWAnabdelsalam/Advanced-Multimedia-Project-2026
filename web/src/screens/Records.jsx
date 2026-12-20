// "My records": one person at a time (me, mum, dad...), a plain-language comparison with the last
// saved result, and a chart per test. Photos are never stored; only numbers and analysis.
import { useEffect, useState } from "react";
import { Trash2, UserPlus } from "lucide-react";
import { addProfile, compareReports, deleteAccount, getProfiles, getRecords, removeProfile, removeRecord } from "../api.js";
import TrendChart from "../components/TrendChart.jsx";
import { useLang } from "../i18n.js";

// Input: none (uses the saved login). Output: the records screen.
export default function Records({ onAccountDeleted }) {
  const { lang, t } = useLang();
  const [profiles, setProfiles] = useState([]);
  const [active, setActive] = useState(null);
  const [records, setRecords] = useState([]);
  const [change, setChange] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const guard = (fn) => async (...a) => { try { setError(""); await fn(...a); } catch (e) { setError(e.message); } };
  const load = guard(async (id) => {
    const recs = await getRecords(id);
    setRecords(recs);
    setChange(recs.length > 1 ? await compareReports(recs.at(-2).markers, recs.at(-1).markers) : null);
  });
  useEffect(() => { guard(async () => { const d = await getProfiles(); setProfiles(d.profiles); setActive(d.profiles[0]?.id ?? null); })(); }, []);
  useEffect(() => { if (active) load(active); }, [active]);

  const series = {}; // test -> its points over time
  records.forEach((r) => r.markers.filter((m) => !m.uncertain).forEach((m) => { // unverified numbers stay out of trends
    (series[m.marker] ||= { meta: m, points: [] }).meta = m;
    series[m.marker].points.push({ date: r.taken_at, value: m.value, status: m.status });
  }));
  const charts = Object.values(series).filter((s) => s.points.length > 1);
  const current = profiles.find((p) => p.id === active);
  const chip = (on) => `rounded-full border px-3 py-1.5 text-sm ${on ? "border-primary bg-primary/10 text-primary" : "border-line hover:border-primary"}`;

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center gap-2">
          {profiles.map((p) => <button key={p.id} onClick={() => setActive(p.id)} className={chip(p.id === active)}>{p.name}</button>)}
          <form className="flex items-center gap-1" onSubmit={guard(async (e) => {
            e.preventDefault();
            const p = await addProfile(name.trim());
            setProfiles([...profiles, p]); setActive(p.id); setName("");
          })}>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t("New person (mum, dad...)", "شخص جديد (ماما، بابا...)")} className="w-44 rounded-full border border-line px-3 py-1.5 text-sm" />
            <button disabled={!name.trim()} aria-label={t("Add person", "أضف شخص")} className="rounded-full bg-primary p-2 text-white disabled:opacity-40"><UserPlus size={14} aria-hidden /></button>
          </form>
        </div>
        {error && <p className="mt-3 text-sm text-abnormal">{error}</p>}
      </div>

      {records.length === 0 && <p className="rounded-2xl border border-line bg-surface p-5">{t(`No saved results for ${current?.name ?? ""} yet. Analyze a report and press "Save" to see it here.`, `مفيش نتايج محفوظة لـ${current?.name ?? ""} لسه. حلّل تقرير واضغط "احفظ" وهتلاقيه هنا.`)}</p>}
      {change && <p className="whitespace-pre-line rounded-2xl bg-primary/5 p-5 text-sm"><b>{t("Change since last time:", "التغيّر عن آخر مرة:")}</b>{"\n"}{lang === "ar" ? change.explanation_ar : change.explanation_en}</p>}
      {charts.length > 0 && <div className="grid gap-3 sm:grid-cols-2">{charts.map((s) => <TrendChart key={s.meta.marker} points={s.points} range={s.meta.range} name={lang === "ar" ? s.meta.name_ar : s.meta.name_en} unit={s.meta.unit} />)}</div>}
      {records.length === 1 && <p className="text-sm text-muted">{t("Save another report for the same person to see charts over time.", "عشان تشوف الرسوم البيانية، احفظ تحليل تاني لنفس الشخص.")}</p>}

      {records.length > 0 && (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {[...records].reverse().map((r) => (
            <li key={r.id} className="flex items-center justify-between p-4 text-sm">
              <span dir="ltr" className="font-display">{r.taken_at}</span>
              <span className="text-muted">{r.markers.length} {t("values", "رقم")} · {r.markers.filter((m) => m.status === "low" || m.status === "high").length} {t("outside normal", "برا الطبيعي")}</span>
              <button aria-label={t("Delete this result", "امسح النتيجة دي")} onClick={guard(async () => { await removeRecord(r.id); await load(active); })} className="text-muted hover:text-abnormal"><Trash2 size={16} aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
      {current && (
        <button onClick={guard(async () => {
          if (!window.confirm(t(`Delete "${current.name}" and all their results for good?`, `تمسح "${current.name}" وكل نتايجه نهائيًا؟`))) return;
          await removeProfile(active);
          const rest = profiles.filter((p) => p.id !== active);
          setProfiles(rest); setActive(rest[0]?.id ?? null); setRecords([]); setChange("");
        })} className="text-xs text-muted hover:text-abnormal">{t(`Delete "${current.name}" and all their results`, `امسح "${current.name}" وكل نتايجه`)}</button>
      )}
      <button onClick={guard(async () => {
        if (!window.confirm(t("Delete your account, every person and every saved result for good? This cannot be undone.",
          "تمسح حسابك وكل الأشخاص وكل النتايج المحفوظة نهائيًا؟ مش هينفع ترجّعهم."))) return;
        await deleteAccount();
        onAccountDeleted();
      })} className="block text-xs text-muted hover:text-abnormal">{t("Delete my account and all saved data", "امسح حسابي وكل البيانات المحفوظة")}</button>
    </section>
  );
}
