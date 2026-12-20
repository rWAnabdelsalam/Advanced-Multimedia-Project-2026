// Three-way choice for sex. Some normal ranges (like hemoglobin) differ for men and women.
// "From report" lets the backend read "Sex: Male/Female" from the photo.
import { useLang } from "../i18n.js";

// Input: the current value and onChange(value).
export default function SexPicker({ value, onChange }) {
  const { t } = useLang();
  const options = [
    { value: "", label: t("Read it from the report", "من التقرير") },
    { value: "male", label: t("Male", "ذكر") },
    { value: "female", label: t("Female", "أنثى") },
  ];
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">
        {t("Sex (some normal ranges are different for men and women)", "النوع (بعض المعدلات الطبيعية بتختلف بين الرجالة والستات)")}
      </legend>
      <div className="inline-flex rounded-xl border border-line bg-surface p-1">
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
            className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${value === o.value ? "bg-primary text-white" : "text-muted hover:text-ink"}`}>
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
