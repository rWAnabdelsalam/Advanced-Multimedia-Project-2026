// A horizontal bar: red "low" zone, green "normal" zone, red "high" zone, and a dot for the value.
// No chart library: just three coloured boxes and one positioned dot.
import { formatNumber, TONE } from "./status.js";

const LOW_END = 20; // the low zone covers 0-20% of the bar
const HIGH_START = 80; // the high zone covers 80-100%

// Input: value and limits (null = no limit). Output: dot position in percent (2 to 98).
export function position(value, low, high) {
  const lowEnd = low === null ? 0 : LOW_END;
  const highStart = high === null ? 100 : HIGH_START;
  const lo = low ?? 0;
  const hi = high ?? lo * 2; // no upper limit: show up to twice the lower limit
  const span = hi - lo || 1;
  let pos;
  if (value < lo) pos = lowEnd - (LOW_END * (lo - value)) / span;
  else if (value > hi) pos = highStart + (20 * (value - hi)) / span;
  else pos = lowEnd + ((highStart - lowEnd) * (value - lo)) / span;
  return Math.min(98, Math.max(2, pos));
}

// Input: the marker result and its tone ("normal", "edge", "abnormal").
export default function RangeBar({ marker, tone }) {
  const [low, high] = marker.range;
  const left = low === null ? 0 : LOW_END;
  const right = high === null ? 100 : HIGH_START;
  const dot = position(marker.value, low, high);

  return (
    <div dir="ltr" className="pt-2" aria-hidden>
      <div className="relative h-2.5 rounded-full bg-abnormal/20">
        <div className="absolute inset-y-0 bg-normal/40" style={{ left: `${left}%`, right: `${100 - right}%` }} />
        <span
          className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow ${TONE[tone].bg}`}
          style={{ left: `${dot}%` }}
        />
      </div>
      <div className="relative mt-1 h-4 font-display text-xs text-muted">
        {low !== null && <span className="absolute -translate-x-1/2" style={{ left: `${left}%` }}>{formatNumber(low)}</span>}
        {high !== null && <span className="absolute -translate-x-1/2" style={{ left: `${right}%` }}>{formatNumber(high)}</span>}
      </div>
    </div>
  );
}
