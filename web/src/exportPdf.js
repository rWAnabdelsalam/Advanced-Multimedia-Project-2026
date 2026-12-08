// "Save as PDF": opens a clean, printable page of the explanation and the browser's print window,
// where the user picks "Save as PDF". Built on this device: no server, no extra library,
// and Arabic text prints correctly because the browser itself draws it. Follows the chosen language.
import { getLang, tr } from "./i18n.js";

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const range = ([lo, hi]) => (lo !== null && hi !== null ? `${lo} - ${hi}` : hi !== null ? `< ${hi}` : `> ${lo}`);

// Input: one marker. Output: an HTML table row (value copied exactly, never rounded).
function row(m, ar) {
  const status = { low: tr("Low", "أقل من الطبيعي"), high: tr("High", "أعلى من الطبيعي"), normal: tr("Normal", "طبيعي") };
  const explain = ar ? m.text_ar : "";
  const about = ar ? m.about_ar : m.about_en;
  return `<tr class="${m.status}"><td>${esc(ar ? m.name_ar : m.name_en)}<br><small>${esc(ar ? m.name_en : m.name_ar)}</small></td>
  <td dir="ltr">${esc((m.qualifier || "") + m.value)} ${esc(m.unit)}</td><td dir="ltr">${esc(range(m.range))}</td>
  <td>${status[m.status]}${m.uncertain ? tr(" (unconfirmed)", " (غير مؤكد)") : ""}</td><td>${esc(explain)} ${esc(about || "")}</td></tr>`;
}

// Input: the backend result. Output: none; opens the print window for "Save as PDF".
export function exportPdf(result) {
  const ar = getLang() === "ar";
  const head = `<tr><th>${tr("Test", "التحليل")}</th><th>${tr("Result", "النتيجة")}</th><th>${tr("Normal range", "المعدل الطبيعي")}</th><th>${tr("Status", "الحالة")}</th><th>${tr("What it means", "الشرح")}</th></tr>`;
  const panels = result.panels.filter((p) => p.markers.length).map((p) =>
    `<h2>${esc(ar ? p.ar : p.en)} <small>${esc(ar ? p.en : p.ar)}</small></h2><table>${head}${p.markers.map((m) => row(m, ar)).join("")}</table>`).join("");
  const count = result.attention_count;
  const summary = ar ? result.summary_ar : count === 0 ? "All your results are within the normal range." : `${count} result(s) are outside the normal range.`;
  const html = `<!doctype html><html lang="${ar ? "ar" : "en"}" dir="${ar ? "rtl" : "ltr"}"><head><meta charset="utf-8"><title>Lab Fahmi - ${tr("Lab results explained", "شرح التحاليل")}</title>
<style>body{font-family:${ar ? "'IBM Plex Sans Arabic'" : "Archivo,'IBM Plex Sans Arabic'"},Tahoma,sans-serif;color:#16202A;margin:24px}h1{color:#0e3527}
table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px}td,th{border:1px solid #E3E8EC;padding:6px;vertical-align:top;text-align:start}
th{background:#F7F9FA}tr.low td:nth-child(4),tr.high td:nth-child(4){color:#D1495B;font-weight:bold}small{color:#5F6B76}
.box{background:#F7F9FA;padding:12px;border-radius:8px;white-space:pre-line}</style></head><body>
<img src="${location.origin}/${ar ? "logo-ar" : "logo"}.svg" alt="Lab Fahmi" style="height:48px"><h1>${esc(summary)}</h1>
<p><small>${new Date().toISOString().slice(0, 10)}</small></p>${panels}
${ar ? `<h2>الشرح</h2><div class="box">${esc(result.spoken_ar)}</div>
<h2>أسئلة للدكتور</h2><ol>${result.questions_ar.map((q) => `<li>${esc(q)}</li>`).join("")}</ol>` : ""}
<p class="box">${esc(ar ? result.disclaimer_ar : result.disclaimer_en)}</p></body></html>`;
  const win = window.open("", "_blank");
  if (!win) return alert(tr("Please allow pop-ups to save the PDF.", "اسمح بفتح النوافذ المنبثقة عشان تحفظ الـPDF."));
  win.document.write(html);
  win.document.close();
  win.onload = () => win.print();
}
