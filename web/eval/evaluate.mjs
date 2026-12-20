// Evaluates the website's engine on the 30 synthetic reports and writes one row per value read to
// python/analysis/js_results.csv (same columns as the Python ocr_results.csv), so both versions
// can be compared in 02_ocr_analysis.ipynb.
//   npm run eval                 -> the engine exactly as shipped
//   npm run eval -- --raw        -> also without preprocessing (OCR on the plain gray photo)
import fs from "node:fs";
import path from "node:path";
import { analyzePath, stopOCR, SYNTHETIC } from "./engine-node.js";

const OUT = path.join(SYNTHETIC, "../../analysis/js_results.csv");
const truth = fs.readFileSync(path.join(SYNTHETIC, "synthetic_truth.csv"), "utf8").trim().split("\n").slice(1)
  .map((l) => { const [file, panel, marker, value] = l.split(","); return { file, marker, value: Number(value) }; });
const files = [...new Set(truth.map((t) => t.file))].sort();
const settings = process.argv.includes("--raw") ? [true, false] : [true];

const rows = [];
for (const clean of settings) {
  for (const file of files) {
    const r = await analyzePath(path.join(SYNTHETIC, file), { clean });
    for (const p of r.panels) for (const m of p.markers)
      rows.push([file, clean ? "True" : "False", m.marker, m.value, Math.round(m.conf ?? 0), m.uncertain ? "True" : "False",
        m.status, r.sex, r.seconds.toFixed(3), m.suggested ?? ""]);
    process.stderr.write(`${clean ? "clean" : "raw"} ${file} ${r.seconds.toFixed(1)}s\n`);
  }
}
fs.writeFileSync(OUT, "file,preprocessing,marker,value_read,conf,uncertain,status_read,sex_read,seconds,suggested\n" + rows.map((r) => r.join(",")).join("\n") + "\n");

// quick summary (the notebook does the full analysis)
for (const clean of settings) {
  const got = new Map(rows.filter((r) => r[1] === (clean ? "True" : "False")).map((r) => [r[0] + "|" + r[2], Number(r[3])]));
  const found = truth.filter((t) => got.has(t.file + "|" + t.marker));
  const exact = found.filter((t) => Math.abs(got.get(t.file + "|" + t.marker) - t.value) < 1e-6);
  const pct = (n) => ((100 * n) / truth.length).toFixed(1) + "%";
  console.log(`${clean ? "with" : "without"} preprocessing: ${truth.length} values, found ${found.length} (${pct(found.length)}), exact ${exact.length} (${pct(exact.length)}), wrong ${found.length - exact.length}, missed ${truth.length - found.length}`);
}
console.log("wrote", OUT);
await stopOCR();
process.exit(0);
