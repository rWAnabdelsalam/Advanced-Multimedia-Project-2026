// Runs the website's own engine (src/engine) in Node, so we can test it without a browser.
// Only two things differ from the browser: how the photo is decoded (jpeg-js) and how the clean
// image is handed to Tesseract (PNG bytes instead of a canvas). Every other step is the same code.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import jpeg from "jpeg-js";
import { PNG } from "pngjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SYNTHETIC = path.join(HERE, "../../python/data/synthetic");

// OpenCV.js is the same file the website loads; run it the way Node's require() would.
export async function loadOpenCV() {
  if (!globalThis.cv) {
    const file = path.join(HERE, "../public/vendor/opencv.js");
    const wrapped = vm.runInThisContext(`(function (module, exports, require, __dirname) {${fs.readFileSync(file, "utf8")}\n})`);
    const mod = { exports: {} };
    wrapped(mod, mod.exports, createRequire(file), path.dirname(file));
    globalThis.cv = mod.exports;
  }
  await new Promise((resolve) => globalThis.cv.then(() => resolve()));
}

// Input: path of a JPEG/PNG photo. Output: the same result object the website builds (no images),
// plus seconds taken.
export async function analyzePath(file, { clean = true } = {}) {
  await loadOpenCV();
  const { preprocess, toGray } = await import("../src/engine/preprocess.js");
  const { readLines } = await import("../src/engine/ocr.js");
  const { interpret } = await import("../src/engine/pipeline.js");
  const bytes = fs.readFileSync(file);
  const raw = file.endsWith(".png") ? PNG.sync.read(bytes) : jpeg.decode(bytes, { useTArray: true, maxMemoryUsageInMB: 1024 });
  const start = performance.now();
  const img = cv.matFromImageData({ data: raw.data, width: raw.width, height: raw.height });
  const done = clean ? preprocess(img) : { clean: toGray(img), stages: {}, angle: 0 };
  const rgba = new cv.Mat();
  cv.cvtColor(done.clean, rgba, cv.COLOR_GRAY2RGBA);
  const png = new PNG({ width: rgba.cols, height: rgba.rows });
  png.data = Buffer.from(rgba.data);
  const lines = await readLines(PNG.sync.write(png), rgba.cols, rgba.rows);
  const result = interpret(lines);
  result.seconds = (performance.now() - start) / 1000;
  new Set([img, rgba, done.clean, ...Object.values(done.stages)]).forEach((m) => m.delete());
  return result;
}

export async function stopOCR() {
  const { getWorker } = await import("../src/engine/ocr.js");
  await (await getWorker()).terminate();
}
