import { analyzePath, stopOCR } from "./engine-node.js";
const r = await analyzePath(process.argv[2]);
for (const p of r.panels) for (const m of p.markers) console.log(m.marker, m.value, m.status, m.uncertain ? "UNSURE" : "", Math.round(m.conf ?? -1), "|", m.source_text ?? "");
console.log(r.ocr_lines.join("\n"));
await stopOCR();
process.exit(0);
