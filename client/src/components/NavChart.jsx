import { useMemo, useState } from 'react';
import { parseNavDate, rupees2, fmtDate } from '../lib/format.js';

// Lightweight SVG line chart of NAV history (data newest-first, as mfapi returns it).
export default function NavChart({ data, height = 260 }) {
  const [hover, setHover] = useState(null);
  const W = 800;
  const H = height;
  const P = { t: 16, r: 12, b: 28, l: 12 };

  const pts = useMemo(() => {
    const series = [...data].reverse().map((d) => ({ t: parseNavDate(d.date), v: Number(d.nav) }));
    if (series.length < 2) return [];
    const t0 = series[0].t.getTime();
    const t1 = series[series.length - 1].t.getTime();
    const vals = series.map((s) => s.v);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    return series.map((s) => ({
      ...s,
      x: P.l + ((s.t.getTime() - t0) / (t1 - t0 || 1)) * (W - P.l - P.r),
      y: P.t + (1 - (s.v - lo) / (hi - lo || 1)) * (H - P.t - P.b),
    }));
  }, [data, H]);

  if (!pts.length) return <p className="muted">Not enough NAV history to chart.</p>;
  const up = pts[pts.length - 1].v >= pts[0].v;
  const color = up ? '#11694a' : '#c2413b';
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1].x},${H - P.b} L${pts[0].x},${H - P.b} Z`;

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    let best = pts[0];
    for (const p of pts) if (Math.abs(p.x - x) < Math.abs(best.x - x)) best = p;
    setHover(best);
  }

  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label="NAV history chart">
        <defs>
          <linearGradient id="navfill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.18" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#navfill)" />
        <path d={line} fill="none" stroke={color} strokeWidth="2" />
        <text x={P.l} y={H - 8} fontSize="12" fill="#5b6b63">{fmtDate(pts[0].t)}</text>
        <text x={W - P.r} y={H - 8} fontSize="12" fill="#5b6b63" textAnchor="end">{fmtDate(pts[pts.length - 1].t)}</text>
        {hover && (
          <>
            <line x1={hover.x} x2={hover.x} y1={P.t} y2={H - P.b} stroke="#9fb3a9" strokeDasharray="4 4" />
            <circle cx={hover.x} cy={hover.y} r="5" fill={color} stroke="#fff" strokeWidth="2" />
          </>
        )}
      </svg>
      {hover && (
        <div className="card" style={{ position: 'absolute', top: 0, right: 0, padding: '0.5rem 0.8rem', fontSize: '0.85rem' }}>
          <strong>{rupees2(hover.v)}</strong> <span className="muted">· {fmtDate(hover.t)}</span>
        </div>
      )}
    </div>
  );
}
