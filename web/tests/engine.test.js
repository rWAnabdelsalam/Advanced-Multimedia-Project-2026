// Fast tests of the rules (no OCR): run with `npm test`.
import { describe, expect, it } from "vitest";
import { interpret, recheck } from "../src/engine/pipeline.js";
import { readRange } from "../src/engine/parser.js";
import { trustedLabRange } from "../src/engine/rules.js";

// OCR lines as Tesseract would give them; conf 95 = sure, lower = unsure.
const lines = (rows) => rows.map(([text, conf = 95]) => ({ text, conf, box: [0, 0, 1, 0.01] }));
const marker = (r, key) => r.panels.flatMap((p) => p.markers).find((m) => m.marker === key);

describe("lab ranges", () => {
  it("reads printed ranges", () => {
    expect(readRange(" mg/dL 70 - 140")).toEqual([70, 140]);
    expect(readRange(" % < 5.7")).toEqual([null, 5.7]);
    expect(readRange(" mg/dL > 40")).toEqual([40, null]);
    expect(readRange(" mg/dL")).toBeNull();
  });
  it("ignores a range whose decimal point was lost (135-175 for 13.5-17.5)", () => {
    expect(trustedLabRange([135, 175], [13.5, 17.5])).toBeNull();
    expect(trustedLabRange([13, 17], [13.5, 17.5])).toEqual([13, 17]);
  });
  it("uses the lab's range and says so", () => {
    const r = interpret(lines([["Sex: Male"], ["Random Glucose 150 mg/dL 70 - 160"]]));
    const m = marker(r, "random_glucose");
    expect(m.range).toEqual([70, 160]);
    expect(m.range_source).toBe("lab");
    expect(m.status).toBe("normal");
  });
});

describe("uncertain values", () => {
  const report = () => interpret(lines([["Sex: Male"], ["Random Glucose 299 mg/dL 70 - 140", 60], ["Hemoglobin 11.0 g/dL 13.5-17.5"]]));

  it("are not rated, counted, explained or asked about", () => {
    const r = report();
    const g = marker(r, "random_glucose");
    expect(g.uncertain).toBe(true);
    expect(g.status).toBe("unverified");
    expect(r.attention_count).toBe(1); // only hemoglobin
    expect(r.verification).toEqual({ detected: 2, verified: 1, to_check: 1, abnormal: 1 });
    expect(r.questions_en.join(" ")).not.toMatch(/Glucose/i);
    expect(r.quick_en.map((q) => q.q).join(" ")).not.toMatch(/Glucose/i);
    expect(r.spoken_ar).not.toContain(g.name_ar + " ");
  });

  it("are rated again right after the user confirms them", () => {
    const r = report();
    const panels = r.panels.map((p) => ({ ...p, markers: p.markers.map((m) => (m.marker === "random_glucose" ? { ...m, value: 99, confirmed: true } : m)) }));
    const after = recheck({ ...r, panels });
    const g = marker(after, "random_glucose");
    expect(g.uncertain).toBe(false);
    expect(g.status).toBe("normal");
    expect(after.verification.to_check).toBe(0);
  });

  it("past a danger limit ask for an urgent check, not an alarm", () => {
    const r = interpret(lines([["Sodium 118 mmol/L 135-145", 50]]));
    const na = marker(r, "sodium");
    expect(na.critical).toBe(false);
    expect(na.verify_urgent).toBe(true);
    const sure = interpret(lines([["Sodium 118 mmol/L 135-145"]]));
    expect(marker(sure, "sodium").critical).toBe(true);
  });

  it("a likely lost decimal point is only suggested, never applied", () => {
    const r = interpret(lines([["Sex: Male"], ["Hemoglobin 132 g/dL"]]));
    const hb = marker(r, "hemoglobin");
    expect(hb.value).toBe(132);
    expect(hb.suggested).toBeCloseTo(13.2);
    expect(hb.status).toBe("unverified");
  });

  it("a different unit is not rated", () => {
    const r = interpret(lines([["Random Glucose 5.5 mmol/L 3.9 - 7.8"]]));
    const g = marker(r, "random_glucose");
    expect(g.unit_ok).toBe(false);
    expect(g.status).toBe("unverified");
  });
});

describe("English mode", () => {
  it("has English questions, summary and quick answers (no Arabic letters)", () => {
    const r = interpret(lines([["Sex: Female"], ["Hemoglobin 10.1 g/dL 12-15.5"], ["Platelets 250 x10^3/uL 150-450"]]));
    const arabic = /[؀-ۿ]/;
    for (const text of [r.summary_en, ...r.questions_en, ...r.quick_en.flatMap((q) => [q.q, q.a])]) expect(text).not.toMatch(arabic);
  });
});
