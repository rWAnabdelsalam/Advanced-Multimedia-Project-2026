// A small line chart of one test over time, with the normal range shaded. Plain SVG, no chart library.
const W = 300, H = 110, PAD = 14;

// Input: points [{ date, value, status }] oldest first, range [low, high] (null = no limit), name, unit.
export default function TrendChart({ points, range, name, unit }) {
  const values = [...points.map((p) => p.value), ...range.filter((r) => r !== null)];
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const x = (i) => PAD + (points.length === 1 ? (W - 2 * PAD) / 2 : (i * (W - 2 * PAD)) / (points.length - 1));
  const y = (v) => H - PAD - ((v - min) / span) * (H - 2 * PAD);
  const [lo, hi] = range;
  const top = hi === null ? PAD : y(hi), bottom = lo === null ? H - PAD : y(lo);
  return (
    <figure className="rounded-xl border border-line p-3">
      <figcaption className="flex justify-between text-sm"><span className="font-medium">{name}</span><span dir="ltr" className="text-xs text-muted">{unit}</span></figcaption>
      <svg dir="ltr" viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full" role="img" aria-label={`${name}: ${points.map((p) => p.value).join(", ")}`}>
        <rect x="0" y={top} width={W} height={Math.max(bottom - top, 0)} className="fill-normal/20" />
        <polyline fill="none" strokeWidth="2" className="stroke-primary" points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")} />
        {points.map((p, i) => (
          <g key={p.date + i}>
            <circle cx={x(i)} cy={y(p.value)} r="4" className={p.status === "normal" ? "fill-normal" : "fill-abnormal"} />
            <text x={x(i)} y={y(p.value) - 8} textAnchor="middle" className="fill-ink font-display text-[10px]">{p.value}</text>
            <text x={x(i)} y={H - 1} textAnchor="middle" className="fill-muted text-[9px]">{p.date.slice(2)}</text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
