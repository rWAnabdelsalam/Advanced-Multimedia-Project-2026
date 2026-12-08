// Reads the summary aloud in Egyptian Arabic with the server's Google voice (play / stop).
// No other voice is used: if the server cannot make audio, a short message is shown instead.
import { useEffect, useRef, useState } from "react";
import { Volume2, Square, Loader2 } from "lucide-react";
import { getVoice, playServer, prepare, setVoice, stop } from "../speech.js";
import { useLang } from "../i18n.js";

// Input: the Arabic script to read (see speechScript.js).
export default function SpeakButton({ text }) {
  const { t } = useLang();
  const [state, setState] = useState("idle"); // idle | loading | speaking
  const [failed, setFailed] = useState(false);
  const control = useRef({});
  const [voice, setVoiceState] = useState(getVoice());

  useEffect(() => () => stop(control.current), []); // stop when leaving the page

  async function start() {
    const c = (control.current = { stopped: false });
    setState("loading");
    setFailed(false);
    let started = false;
    try {
      const plan = await prepare(text);
      if (plan.engine === "browser") throw new Error("no server voice");
      await playServer(plan.chunks, c, () => { started = true; setState("speaking"); });
    } catch {
      if (!started && !c.stopped) setFailed(true);
    }
    if (control.current === c) setState("idle");
  }

  function toggle() {
    if (state === "idle") return start();
    stop(control.current);
    setState("idle");
  }

  const Icon = state === "loading" ? Loader2 : state === "speaking" ? Square : Volume2;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button onClick={toggle} aria-pressed={state !== "idle"}
        className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/10">
        <Icon size={16} className={state === "loading" ? "animate-spin" : ""} aria-hidden />
        {state === "loading" ? t("Preparing audio...", "بيجهّز الصوت...") : state === "speaking" ? t("Stop", "إيقاف") : t("Listen to the summary", "اسمع الملخص")}
      </button>
      <select value={voice} aria-label={t("Voice", "الصوت")} disabled={state !== "idle"} className="rounded-lg border border-line bg-surface px-2 py-2 text-sm text-muted"
        onChange={(e) => { setVoice(e.target.value); setVoiceState(e.target.value); }}>
        <option value="female">{t("Female voice", "صوت أنثى")}</option>
        <option value="male">{t("Male voice", "صوت راجل")}</option>
      </select>
      {failed && (
        <span role="alert" className="w-full text-sm text-abnormal">
          {t("Sorry, we can't fetch the audio explanation right now. Please try again later.",
            "آسفين، مش قادرين نجيب الشرح الصوتي دلوقتي. جرّب تاني بعد شوية.")}
        </span>
      )}
    </span>
  );
}
