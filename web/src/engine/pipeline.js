// JavaScript version of python/backend/pipeline.py + the /analyze part of main.py.
// The whole pipeline, photo in, explained results out, running inside the browser:
// the photo never leaves the user's device.
/* global cv */
import { TEMPLATES } from "./loaders.js";
import { readLines } from "./ocr.js";
import { detectPanels } from "./panels.js";
import { detectSex, parseReport } from "./parser.js";
import { preprocess, toGray } from "./preprocess.js";
import { checkQuality } from "./quality.js";
import { attachSources, finish } from "./results.js";

const DISCLAIMER_EN = "This is a simple explanation of your numbers, not a diagnosis. Please review your results with your doctor.";
let cvReady = null;

// Output: a promise that resolves when OpenCV.js (public/vendor/opencv.js, ~10 MB, cached) is loaded.
export function loadOpenCV() {
  if (!cvReady) cvReady = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/vendor/opencv.js";
    // `cv` is "thenable": it calls back when its WebAssembly is ready. It hands back itself, which is
    // also thenable, so we resolve with no value (resolving with cv would make the promise loop).
    script.onload = () => cv.then(() => resolve());
    script.onerror = () => reject(new Error("Could not load OpenCV."));
    document.head.appendChild(script);
  });
  return cvReady;
}

// Input: a File. Output: an <img> element with the photo, decoded in memory.
function decode(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("This file is not an image we can open."));
    img.src = URL.createObjectURL(file);
  });
}

// Input: a Mat and a width. Output: a small JPEG data URL for the screen (like to_data_url in main.py).
function toDataUrl(mat, width = 700) {
  const small = new cv.Mat();
  cv.resize(mat, small, new cv.Size(width, Math.round((width * mat.rows) / mat.cols)), 0, 0, cv.INTER_AREA);
  const canvas = document.createElement("canvas");
  cv.imshow(canvas, small);
  small.delete();
  return canvas.toDataURL("image/jpeg", 0.8);
}

// Input: photo File, optional sex, and switches for preprocessing and the quality check.
// Output: the same JSON the Python /analyze endpoint returns.
// onStage(name) is called as each step starts: "quality", "clean", "read", "check", "explain".
export async function analyze(file, sex = null, { clean = true, check = true, onStage = () => {} } = {}) {
  // tell the screen which step starts, then give the browser a moment to show it before the heavy work
  const stage = async (name) => { onStage(name); await new Promise((r) => setTimeout(r, 30)); };
  await stage("quality");
  await loadOpenCV();
  const photo = await decode(file);
  const img = cv.imread(photo);
  URL.revokeObjectURL(photo.src);
  const gray = toGray(img);
  const quality = checkQuality(gray);
  if (check && !quality.ok) {
    const out = { quality, stages: { original: toDataUrl(img) } };
    [img, gray].forEach((m) => m.delete());
    return out;
  }
  await stage("clean");
  const done = clean ? preprocess(img) : { clean: gray, stages: {}, angle: 0 };
  await stage("read");
  const canvas = document.createElement("canvas");
  cv.imshow(canvas, done.clean);
  const lines = await readLines(canvas, canvas.width, canvas.height);
  await stage("check");
  const result = { quality, skew_angle: done.angle, ...interpret(lines, sex) };
  await stage("explain");
  result.stages = { original: toDataUrl(img) };
  for (const [name, mat] of Object.entries(done.stages)) result.stages[name] = toDataUrl(mat);
  if (done.stages.straight) {
    result.source = toDataUrl(done.stages.straight, 1100); // the OCR boxes are measured on this page
    result.source_size = [done.stages.straight.cols, done.stages.straight.rows];
  }
  new Set([img, gray, done.clean, ...Object.values(done.stages)]).forEach((m) => m.delete());
  return result;
}

// Input: OCR lines and an optional sex. Output: sex, panels, summary, questions... (no images).
// Used by analyze() in the browser and by the evaluation script in web/eval/, so both test the same code.
export function interpret(lines, sex = null) {
  const texts = lines.map((l) => l.text);
  const text = texts.join("\n");
  sex = sex || detectSex(text);
  const [known, unknown] = parseReport(texts);
  attachSources(known, unknown, lines);
  return { sex, ...finish(known, unknown, sex, detectPanels(text)),
    disclaimer_ar: TEMPLATES.disclaimer, disclaimer_en: DISCLAIMER_EN, ocr_lines: texts };
}

// Input: the result after the user confirmed a value. Output: panels, summary... recalculated.
export function recheck(result) {
  const known = result.panels.flatMap((p) => p.markers.map((m) => (({ ...m }))));
  return finish(known, result.unknown, result.sex, result.panels.map((p) => p.id));
}
