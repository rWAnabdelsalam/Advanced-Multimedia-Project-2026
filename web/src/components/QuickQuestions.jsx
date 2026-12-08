// Up to three one-click questions about this report. Tap one to see its answer; no typing, no chat.
import { useState } from "react";

// Input: the list of { q, a } from the backend (answers are already written, so nothing is fetched).
export default function QuickQuestions({ items }) {
  const [open, setOpen] = useState(null);
  if (!items?.length) return null;
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        {items.map((it, i) => (
          <button key={it.q} onClick={() => setOpen(open === i ? null : i)} aria-pressed={open === i}
            className={`rounded-full border px-3 py-1.5 text-sm ${open === i ? "border-primary bg-primary/10 text-primary" : "border-line text-ink hover:border-primary"}`}>
            {it.q}
          </button>
        ))}
      </div>
      {open !== null && <p className="mt-3 whitespace-pre-line rounded-xl bg-primary/5 p-3 text-sm">{items[open].a}</p>}
    </div>
  );
}
