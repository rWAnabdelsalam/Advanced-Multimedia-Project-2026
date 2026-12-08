// Shows the strip of the original page where a value was read, with a box around it.
// Input: the marker (its `box` is [x, y, w, h] as fractions of the page), the page image and its [width, height].
export default function SourceView({ marker, source, size }) {
  const [x, y, w, h] = marker.box;
  const pad = Math.max(h * 3, 0.02);
  const top = Math.max(0, y - pad);
  const frac = Math.min(1, y + h + pad) - top; // height of the strip, as a fraction of the page
  return (
    <div dir="ltr" className="relative mt-3 overflow-hidden rounded-lg ring-1 ring-line"
      style={{ aspectRatio: `${size[0]} / ${size[1] * frac}` }}>
      <img src={source} alt="Where this value was read" className="absolute w-full" style={{ top: `${(-top / frac) * 100}%` }} />
      <span className="absolute rounded border-2 border-edge bg-edge/20"
        style={{ left: `${x * 100}%`, width: `${w * 100}%`, top: `${((y - top) / frac) * 100}%`, height: `${(h / frac) * 100}%` }} />
    </div>
  );
}
