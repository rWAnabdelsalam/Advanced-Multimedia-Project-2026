// Saves the cleaned image the OCR sees, to look at a misread by eye.
import fs from "node:fs";
import jpeg from "jpeg-js";
import { PNG } from "pngjs";
import { loadOpenCV } from "./engine-node.js";
await loadOpenCV();
const { preprocess } = await import("../src/engine/preprocess.js");
const raw = jpeg.decode(fs.readFileSync(process.argv[2]), { useTArray: true });
const done = preprocess(cv.matFromImageData({ data: raw.data, width: raw.width, height: raw.height }));
const rgba = new cv.Mat(); cv.cvtColor(done.clean, rgba, cv.COLOR_GRAY2RGBA);
const png = new PNG({ width: rgba.cols, height: rgba.rows }); png.data = Buffer.from(rgba.data);
fs.writeFileSync(process.argv[3], PNG.sync.write(png));
process.exit(0);
