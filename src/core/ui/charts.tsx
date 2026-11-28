/** Lightweight SVG charts (no chart library): bar, line, multi-line and sparkline. */
import { fmtDate } from "@/core/lib/dates";

export interface Bar { l: string; v: number }
export function BarChart({ bars, label, fmtv }: { bars: Bar[]; label: string; fmtv: (v: number) => string }) {
  const W = 340, H = 150, L = 6, R = 6, T = 18, B = 22, n = bars.length;
  const max = Math.max(1, ...bars.map((b) => b.v)), bw = (W - L - R) / n;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {bars.map((b, i) => {
        const h = ((H - T - B) * b.v) / max, x = L + i * bw + bw * 0.18, w = bw * 0.64, y = H - B - h;
        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={Math.max(h, b.v ? 2 : 0)} rx={4} className={i === n - 1 ? "bar-now" : "bar"} />
            {(i === n - 1 || b.v === max) && <text className="endlbl" x={x + w / 2} y={y - 5} textAnchor="middle">{fmtv(b.v)}</text>}
            <text className="lbl" x={x + w / 2} y={H - 7} textAnchor="middle">{b.l}</text>
          </g>
        );
      })}
    </svg>
  );
}

export interface LinePoint { l: string; v: number; v2?: number }
/** Single series; optional v2 drawn as a thin second line (e.g. a moving average). */
export function LineChart({ pts, label, axis, end, area = true, thin = false }: { pts: LinePoint[]; label: string; axis: (v: number) => string; end: (v: number) => string; area?: boolean; thin?: boolean }) {
  const W = 340, H = 190, L = 34, R = 44, T = 14, B = 26;
  const vals = pts.map((p) => p.v).concat(pts.filter((p) => p.v2 != null).map((p) => p.v2!));
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi === lo) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.15;
  lo -= pad; hi += pad;
  if (lo < 0 && Math.min(...vals) >= 0) lo = 0;
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, pts.length - 1);
  const y = (v: number) => T + ((hi - v) * (H - T - B)) / (hi - lo);
  const line = pts.map((p, i) => x(i) + "," + y(p.v));
  const avg = pts.map((p, i) => (p.v2 != null ? x(i) + "," + y(p.v2) : null)).filter(Boolean) as string[];
  const lp = pts[pts.length - 1];
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {[0, 1, 2, 3].map((g) => {
        const v = lo + ((hi - lo) * g) / 3, yy = y(v);
        return (
          <g key={g}>
            <line className="grid" x1={L} x2={W - R} y1={yy} y2={yy} />
            <text className="lbl" x={L - 6} y={yy + 3} textAnchor="end">{axis(v)}</text>
          </g>
        );
      })}
      {area && <path className="area" d={`M${x(0)},${H - B} L${line.join(" L")} L${x(pts.length - 1)},${H - B} Z`} />}
      <polyline className={thin ? "line thin" : "line"} points={line.join(" ")} />
      {avg.length > 1 && <polyline className="line2" points={avg.join(" ")} />}
      {pts.length <= 30 && pts.map((p, i) => { const e = i === pts.length - 1; return <circle key={i} className={e ? "end" : "dot"} cx={x(i)} cy={y(p.v)} r={e ? 5 : 3} />; })}
      <text className="endlbl" x={x(pts.length - 1) + 8} y={y(lp.v) + 4}>{end(lp.v)}</text>
      <text className="lbl" x={x(0)} y={H - 8}>{pts[0].l}</text>
      <text className="lbl" x={x(pts.length - 1)} y={H - 8} textAnchor="end">{lp.l}</text>
    </svg>
  );
}

export interface Series { name: string; color: string; pts: { date: string; v: number }[] }
/** Several series on a shared date axis (one per routine day). */
export function MultiLineChart({ series, label, axis, end }: { series: Series[]; label: string; axis: (v: number) => string; end: (v: number) => string }) {
  const W = 340, H = 200, L = 34, R = 40, T = 14, B = 26;
  const dates = [...new Set(series.flatMap((s) => s.pts.map((p) => p.date)))].sort();
  const vals = series.flatMap((s) => s.pts.map((p) => p.v));
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi === lo) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.15;
  lo = Math.max(0, lo - pad); hi += pad;
  const x = (d: string) => L + (dates.indexOf(d) * (W - L - R)) / Math.max(1, dates.length - 1);
  const y = (v: number) => T + ((hi - v) * (H - T - B)) / (hi - lo);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {[0, 1, 2, 3].map((g) => {
        const v = lo + ((hi - lo) * g) / 3, yy = y(v);
        return (
          <g key={g}>
            <line className="grid" x1={L} x2={W - R} y1={yy} y2={yy} />
            <text className="lbl" x={L - 6} y={yy + 3} textAnchor="end">{axis(v)}</text>
          </g>
        );
      })}
      {series.map((ser) => (
        <g key={ser.name}>
          {ser.pts.length > 1 && <polyline fill="none" stroke={ser.color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" points={ser.pts.map((p) => x(p.date) + "," + y(p.v)).join(" ")} />}
          {ser.pts.map((p, i) => {
            const last = i === ser.pts.length - 1;
            return (
              <g key={p.date}>
                <circle cx={x(p.date)} cy={y(p.v)} r={last ? 5 : 3.5} fill={last ? ser.color : "var(--surface)"} stroke={ser.color} strokeWidth={2} />
                {last && <text className="endlbl" x={x(p.date) + 8} y={y(p.v) + 4}>{end(p.v)}</text>}
              </g>
            );
          })}
        </g>
      ))}
      <text className="lbl" x={L} y={H - 8}>{fmtDate(dates[0])}</text>
      <text className="lbl" x={W - R} y={H - 8} textAnchor="end">{fmtDate(dates[dates.length - 1])}</text>
    </svg>
  );
}

export function Sparkline({ values }: { values: number[] }) {
  const pts = values.slice(-10), W = 86, H = 32;
  if (pts.length < 2) return <span />;
  let lo = Math.min(...pts), hi = Math.max(...pts);
  if (hi === lo) { hi += 1; lo -= 1; }
  const d = pts.map((v, i) => (i ? "L" : "M") + (2 + (i * (W - 4)) / (pts.length - 1)).toFixed(1) + "," + (H - 3 - ((v - lo) * (H - 6)) / (hi - lo)).toFixed(1)).join(" ");
  return <svg className="spark" viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><path d={d} /></svg>;
}
