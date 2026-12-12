// JavaScript version of python/backend/ocr.py (Rwan).
// Tesseract.js is the same Tesseract OCR engine, compiled to run inside the browser.
import { createWorker } from "tesseract.js";

let worker = null;

// Output: a ready Tesseract worker (made once). PSM 6 = "treat the page as one block of text",
// which keeps each table row (name, value, unit, range) together on one line.
export async function getWorker() {
  if (!worker) {
    worker = await createWorker("eng");
    await worker.setParameters({ tessedit_pageseg_mode: "6" });
  }
  return worker;
}

// Input: the words of one line ({text, bbox, confidence}) and the image size.
// Output: {text, box, conf}. box = [x, y, w, h] as fractions (0-1) of the image;
// conf = the lowest confidence among words with digits (or among all words if none).
export function lineInfo(words, width, height) {
  const left = Math.min(...words.map((w) => w.bbox.x0));
  const top = Math.min(...words.map((w) => w.bbox.y0));
  const right = Math.max(...words.map((w) => w.bbox.x1));
  const bottom = Math.max(...words.map((w) => w.bbox.y1));
  const digits = words.filter((w) => /\d/.test(w.text)).map((w) => w.confidence);
  return {
    text: words.map((w) => w.text).join(" "),
    box: [left / width, top / height, (right - left) / width, (bottom - top) / height],
    conf: Math.min(...(digits.length ? digits : words.map((w) => w.confidence))),
  };
}

// Input: the clean image (a canvas in the browser, PNG bytes in the test script) and its size.
// Output: list of lines (see lineInfo), top to bottom.
export async function readLines(image, width, height) {
  const w = await getWorker();
  const { data } = await w.recognize(image, {}, { blocks: true });
  const lines = [];
  for (const block of data.blocks || [])
    for (const para of block.paragraphs)
      for (const line of para.lines) {
        const words = line.words.filter((x) => x.text.trim()).map((x) => ({ ...x, text: x.text.trim() }));
        if (words.length) lines.push(lineInfo(words, width, height));
      }
  return lines;
}
