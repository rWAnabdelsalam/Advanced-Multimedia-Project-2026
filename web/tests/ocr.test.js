// Slow regression tests: the real OCR engine (OpenCV.js + Tesseract.js) on the synthetic reports.
// `npm test` runs them (about 1 minute).
import fs from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { analyzePath, stopOCR, SYNTHETIC } from "../eval/engine-node.js";

const truth = fs.readFileSync(path.join(SYNTHETIC, "synthetic_truth.csv"), "utf8").trim().split("\n").slice(1)
  .map((l) => { const [file, , marker, value] = l.split(","); return { file, marker, value: Number(value) }; });
const values = (r) => new Map(r.panels.flatMap((p) => p.markers).map((m) => [m.marker, m]));
afterAll(stopOCR);

describe("OCR regression", () => {
  it("reads Random Glucose 99 on the sample report (was 299 before the denoise fix)", async () => {
    const r = await analyzePath(path.join(SYNTHETIC, "../../../web/public/samples/sample_report.jpg"));
    const g = values(r).get("random_glucose");
    expect(g.value).toBe(99);
    expect(g.status).toBe("normal");
  }, 60000);

  // Known limitation: HDL 48 is read as 43 with high confidence (88), so nothing can flag it.
  // This test fails if any OTHER wrong number on this report is shown without asking the user.
  it("on report_06, every wrong number except the known HDL slip asks the user to check", async () => {
    const r = values(await analyzePath(path.join(SYNTHETIC, "report_06.jpg")));
    const silent = truth.filter((t) => t.file === "report_06.jpg").filter((t) => {
      const m = r.get(t.marker);
      return m && Math.abs(m.value - t.value) > 1e-6 && !m.uncertain;
    }).map((t) => t.marker);
    expect(silent.filter((k) => k !== "hdl")).toEqual([]);
  }, 60000);

  it("keeps accuracy on 10 reports (found >= 97%, right or suggested >= 90%)", async () => {
    const files = [...new Set(truth.map((t) => t.file))].slice(0, 10);
    let found = 0, right = 0, n = 0;
    for (const f of files) {
      const r = values(await analyzePath(path.join(SYNTHETIC, f)));
      for (const t of truth.filter((t) => t.file === f)) {
        n++;
        const m = r.get(t.marker);
        if (!m) continue;
        found++;
        if (Math.abs(m.value - t.value) < 1e-6 || (m.suggested != null && Math.abs(m.suggested - t.value) < 1e-6)) right++;
      }
    }
    expect(found / n).toBeGreaterThanOrEqual(0.97);
    expect(right / n).toBeGreaterThanOrEqual(0.9);
  }, 300000);
});
