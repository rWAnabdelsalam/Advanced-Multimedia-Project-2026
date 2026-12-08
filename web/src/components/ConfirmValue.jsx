// Asks the user to confirm ONE number the OCR was not sure about. We never guess it for them.
import { useState } from "react";
import { useLang } from "../i18n.js";

// Input: the marker, and onConfirm(newValue) which the parent sends to the server.
export default function ConfirmValue({ marker, onConfirm }) {
  const { t } = useLang();
  const [value, setValue] = useState(String(marker.value));
  const ok = value !== "" && Number.isFinite(Number(value));
  return (
    <div className="mt-3 rounded-xl bg-edge/10 p-3 text-sm">
      <p className="font-medium text-ink">{t("We are not sure we read this number correctly. Look at the paper (tap \"Show where we read it\") and type the right number:", "مش متأكدين إن الرقم ده اتقرا صح. بُص على الورقة (من \"شوف مكانه\") وأكّد الرقم:")}</p>
      <div dir="ltr" className="mt-2 flex items-center gap-2">
        <input type="number" step="any" value={value} onChange={(e) => setValue(e.target.value)}
          className="w-28 rounded-lg border border-line bg-surface px-3 py-1.5 font-display" />
        <span className="text-xs text-muted">{marker.unit}</span>
        <button disabled={!ok} onClick={() => onConfirm(Number(value))}
          className="rounded-lg bg-primary px-3 py-1.5 text-white disabled:opacity-40">{t("Confirm", "أكّد")}</button>
      </div>
    </div>
  );
}
