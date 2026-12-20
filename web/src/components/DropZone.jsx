// A box you can drag a photo onto. Shows a preview once a photo is chosen.
import { useEffect, useState } from "react";
import { Upload } from "lucide-react";
import { useLang } from "../i18n.js";

// Input: the chosen file (or null) and onFile(file) to report a new one.
export default function DropZone({ file, onFile }) {
  const { t } = useLang();
  const [over, setOver] = useState(false);
  const [preview, setPreview] = useState("");

  // Make a temporary local URL for the preview; free it when the file changes.
  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function drop(e) {
    e.preventDefault();
    setOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && dropped.type.startsWith("image/")) onFile(dropped);
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={`grid min-h-56 place-items-center rounded-2xl border-2 border-dashed p-4 transition-colors ${
        over ? "border-primary bg-primary/5" : "border-line bg-surface"
      }`}
    >
      {preview ? (
        <figure className="text-center">
          <img src={preview} alt={t("Your report", "صورة التقرير")} className="mx-auto max-h-72 rounded-lg object-contain" />
          <figcaption dir="ltr" className="mt-2 text-sm text-muted">{file.name}</figcaption>
        </figure>
      ) : (
        <div className="text-center text-muted">
          <Upload className="mx-auto mb-2" size={28} aria-hidden />
          <p className="font-medium text-ink">{t("Drag your report photo here", "اسحب صورة التقرير هنا")}</p>
          <p className="text-sm">{t("JPG or PNG, up to 15 MB", "JPG أو PNG، لحد 15 ميجا")}</p>
        </div>
      )}
    </div>
  );
}
