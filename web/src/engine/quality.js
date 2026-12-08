// JavaScript version of python/backend/quality.py (Abdelrahman).
// Reject photos that are too small, blurry, dark or washed out, with a clear retake message.
/* global cv */

const MIN_SIDE = 600; // pixels; below this the letters are too tiny to read
const MIN_SHARPNESS = 40; // variance of the Laplacian; below this the photo is blurry
const MIN_BRIGHT = 60; // mean gray level (0 = black, 255 = white)
const MAX_INK = 150; // the darkest 0.1% of pixels must be darker than this (real ink)

const MESSAGES = { // problem -> [English, Egyptian Arabic]
  small: ["The photo is too small. Move closer or use a higher resolution.", "الصورة صغيرة. قرّب الموبايل من الورقة أو صوّر بجودة أعلى."],
  blurry: ["The photo is blurry. Hold the phone still and tap the screen to focus.", "الصورة مهزوزة. ثبّت الموبايل واضغط على الشاشة عشان يظبط الفوكس."],
  dark: ["The photo is too dark. Take it near a window or turn on the light.", "الصورة ضلمة. صوّر جنب شباك أو نوّر النور."],
  bright: ["The text looks washed out. Turn off the flash and avoid glare.", "الكلام باهت في الصورة. اقفل الفلاش وابعد عن اللمعة."],
};

// Input: gray Mat. Output: variance of the Laplacian (higher = sharper), measured at 1000 px wide.
export function sharpness(gray) {
  const small = new cv.Mat(), lap = new cv.Mat(), mean = new cv.Mat(), std = new cv.Mat();
  cv.resize(gray, small, new cv.Size(1000, Math.round((1000 * gray.rows) / gray.cols)));
  cv.Laplacian(small, lap, cv.CV_64F);
  cv.meanStdDev(lap, mean, std);
  const value = std.doubleAt(0, 0) ** 2;
  [small, lap, mean, std].forEach((m) => m.delete());
  return value;
}

// Input: gray Mat and a percentage. Output: that percentile of the gray levels (like np.percentile).
function percentile(gray, pct) {
  const counts = new Array(256).fill(0);
  for (const v of gray.data) counts[v]++;
  const target = (pct / 100) * (gray.data.length - 1);
  let seen = 0;
  for (let level = 0; level < 256; level++) {
    seen += counts[level];
    if (seen > target) return level;
  }
  return 255;
}

// Input: gray Mat. Output: { ok, problems, sharpness, brightness, size, messages_en, messages_ar }.
export function checkQuality(gray) {
  const sharp = sharpness(gray);
  const bright = cv.mean(gray)[0];
  const problems = [];
  if (Math.min(gray.rows, gray.cols) < MIN_SIDE) problems.push("small");
  if (sharp < MIN_SHARPNESS) problems.push("blurry");
  if (bright < MIN_BRIGHT) problems.push("dark");
  if (percentile(gray, 0.1) > MAX_INK) problems.push("bright");
  return {
    ok: problems.length === 0, problems,
    sharpness: Math.round(sharp * 10) / 10, brightness: Math.round(bright * 10) / 10, size: [gray.cols, gray.rows],
    messages_en: problems.map((p) => MESSAGES[p][0]), messages_ar: problems.map((p) => MESSAGES[p][1]),
  };
}
