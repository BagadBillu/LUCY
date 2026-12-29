// Charts drawn as plain SVG: ring, lines over time and paired bars.
// Every chart can be read with the mouse, by touch, with the keyboard, and as a table.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { axisMoney, rupees } from '@shared/money.js';
import { ticks, ticksBetween } from '@shared/scale.js';

export const GREEN = '#8ebb5a';
export const WHITE = '#ffffff';
const nice = (v) => `Rs. ${rupees(v).replace(/^(-?)₹/, '$1')}`;

export function Legend({ items }) {
  return <ul className="legend">{items.map((i) => <li key={i.label}><span style={i.outline ? { background: 'transparent', boxShadow: 'inset 0 0 0 1.5px #fff' } : { background: i.color }} />{i.label}</li>)}</ul>;
}

// parts: [{label, value, color, outline}]. Two or three parts at most.
export function Donut({ parts, size = 225, ring = 28, label, format = nice }) {
  const [on, setOn] = useState(null);
  const total = parts.reduce((s, p) => s + Math.max(p.value, 0), 0);
  const R = size / 2 - 2;
  const r = R - ring;
  const shown = parts.filter((p) => p.value > 0);
  const gap = shown.length > 1 ? 0.018 : 0;
  let at = 0;
  const point = (rad, a) => `${(size / 2 + rad * Math.cos(a)).toFixed(2)} ${(size / 2 - rad * Math.sin(a)).toFixed(2)}`;
  const arcs = shown.map((p) => {
    const turn = (p.value / total) * Math.PI * 2;
    const a = at + gap / 2;
    const b = at + Math.max(turn - gap / 2, gap / 2 + 0.004);
    at += turn;
    const big = b - a > Math.PI ? 1 : 0;
    const d = shown.length === 1
      ? `M${point(R, 0)}A${R} ${R} 0 1 0 ${point(R, Math.PI)}A${R} ${R} 0 1 0 ${point(R, 0)}ZM${point(r, 0)}A${r} ${r} 0 1 1 ${point(r, Math.PI)}A${r} ${r} 0 1 1 ${point(r, 0)}Z`
      : `M${point(R, a)}A${R} ${R} 0 ${big} 0 ${point(R, b)}L${point(r, b)}A${r} ${r} 0 ${big} 1 ${point(r, a)}Z`;
    return { ...p, d, share: p.value / total };
  });
  const cur = on !== null ? arcs[on] : null;
  return (
    <div className="donut" style={{ width: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${format(p.value)}`).join(', ')}`} onMouseLeave={() => setOn(null)}>
        {arcs.map((p, i) => <path key={p.label} d={p.d} fillRule="evenodd" fill={p.outline ? '#171a18' : p.color} stroke="#fff" strokeWidth={p.outline ? 1.2 : 0.6} opacity={on !== null && on !== i ? 0.45 : 1} onMouseEnter={() => setOn(i)} onClick={() => setOn(on === i ? null : i)} />)}
      </svg>
      {cur && <div className="donut-mid" aria-hidden="true"><b>{(cur.share * 100).toFixed(1)}%</b><span>{cur.label}</span></div>}
    </div>
  );
}

export function useBox() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return undefined;
    const watch = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  return [ref, w];
}

function Tip({ x, w, children }) {
  const right = x > w * 0.55;
  return <div className="tip" style={right ? { right: w - x + 12 } : { left: x + 12 }} aria-hidden="true">{children}</div>;
}

// lines: [{key,label,color}] · rows: [{x, xLabel, [key]: value}]. With `t` (a day number) in every
// row the points are spaced by date, otherwise evenly.
export function LineChart({ rows, lines, height = 260, label, format = nice, axis = axisMoney, from0 = true, area = false, xTicks = 6 }) {
  const [box, w] = useBox();
  const [at, setAt] = useState(null);
  const tipId = useId();
  const pad = { l: 58, r: 14, t: 12, b: 28 };
  const values = rows.flatMap((r) => lines.map((l) => r[l.key])).filter(Number.isFinite);
  const scale = useMemo(() => (from0 ? ticks(Math.max(...values, 0)) : ticksBetween(Math.min(...values), Math.max(...values))), [values, from0]); // eslint-disable-line
  const [lo, hi] = [scale[0], scale[scale.length - 1]];
  const last = rows.length - 1;
  const place = (i) => (Number.isFinite(rows[0]?.t) ? (rows[i].t - rows[0].t) / (rows[last].t - rows[0].t || 1) : i / (last || 1)); // 0 to 1
  const nearest = (part) => { let lowest = 0; let highest = last; while (highest - lowest > 1) { const mid = (lowest + highest) >> 1; if (place(mid) < part) lowest = mid; else highest = mid; } return part - place(lowest) <= place(highest) - part ? lowest : highest; };
  const X = (i) => pad.l + place(i) * Math.max(w - pad.l - pad.r, 1);
  const Y = (v) => pad.t + (1 - (v - lo) / (hi - lo || 1)) * (height - pad.t - pad.b);
  const near = (e) => { const b = e.currentTarget.getBoundingClientRect(); setAt(nearest(Math.min(Math.max((e.clientX - b.left - pad.l) / Math.max(w - pad.l - pad.r, 1), 0), 1))); };
  const path = (k) => rows.map((r, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(r[k]).toFixed(1)}`).join('');
  const parts = Math.max(Math.min(xTicks, Math.floor((w - pad.l - pad.r) / 92), last), 1);
  const marks = rows.length > 1 ? [...new Set(Array.from({ length: parts + 1 }, (_, k) => nearest(k / parts)))] : [];
  const cur = at !== null ? rows[Math.min(at, rows.length - 1)] : null;
  const keys = (e) => {
    const go = { ArrowRight: 1, ArrowLeft: -1, PageUp: 12, PageDown: -12 }[e.key];
    if (go) { e.preventDefault(); setAt(Math.min(Math.max((at ?? (go > 0 ? -1 : rows.length)) + go, 0), rows.length - 1)); }
    if (e.key === 'Home') { e.preventDefault(); setAt(0); } if (e.key === 'End') { e.preventDefault(); setAt(rows.length - 1); } if (e.key === 'Escape') setAt(null);
  };
  return (
    <div className="chart" ref={box} style={{ height }}>
      {w > 0 && rows.length > 1 && (
        <svg width={w} height={height} role="img" tabIndex={0} aria-label={`${label}. Use the left and right arrow keys to read the values.`} aria-describedby={tipId} onPointerMove={near} onPointerDown={near} onPointerLeave={() => setAt(null)} onKeyDown={keys} onBlur={() => setAt(null)}>
          {scale.map((t) => <g key={t}><line x1={pad.l} x2={w - pad.r} y1={Y(t)} y2={Y(t)} stroke="#ffffff1f" /><text x={pad.l - 8} y={Y(t) + 4} textAnchor="end">{axis(t)}</text></g>)}
          {marks.map((i, n, all) => <text key={i} x={X(i)} y={height - 8} textAnchor={n === 0 ? 'start' : n === all.length - 1 ? 'end' : 'middle'}>{rows[i].xLabel ?? rows[i].x}</text>)}
          {area && lines.filter((l) => !l.dash).map((l) => <path key={l.key} d={`${path(l.key)}L${X(rows.length - 1)} ${Y(lo)}L${X(0)} ${Y(lo)}Z`} fill={l.color} opacity=".1" />)}
          {lines.map((l) => <path key={l.key} d={path(l.key)} fill="none" stroke={l.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={l.dash ? '5 5' : undefined} />)}
          {cur && <g><line x1={X(at)} x2={X(at)} y1={pad.t} y2={height - pad.b} stroke="#ffffff66" />{lines.map((l) => <circle key={l.key} cx={X(at)} cy={Y(cur[l.key])} r="4.5" fill={l.color} stroke="#171a18" strokeWidth="2" />)}</g>}
        </svg>
      )}
      {cur && w > 0 && <Tip x={X(at)} w={w}><p>{cur.tip ?? cur.xLabel ?? cur.x}</p>{lines.map((l) => <div key={l.key}><i style={{ background: l.color }} /><span>{l.label}</span><b>{format(cur[l.key])}</b></div>)}</Tip>}
      <span className="sr" id={tipId} aria-live="polite">{cur ? `${cur.tip ?? cur.xLabel ?? cur.x}: ${lines.map((l) => `${l.label} ${format(cur[l.key])}`).join(', ')}` : ''}</span>
    </div>
  );
}

// Bars side by side (or stacked) for each year. lines: [{key,label,color}] rows: [{x, …}]
// `curve`: the key of one line drawn over the bars · `more(row)`: extra [label, value] pairs for the hover box
export function Bars({ rows, lines, height = 260, label, format = nice, axis = axisMoney, stacked = false, curve, more, maxBar = 24 }) {
  const [box, w] = useBox();
  const [at, setAt] = useState(null);
  const tipId = useId();
  const pad = { l: 58, r: 6, t: 12, b: 28 };
  const solid = lines.filter((l) => l.key !== curve);
  const over = lines.find((l) => l.key === curve);
  const top = Math.max(...rows.map((r) => (stacked ? lines.reduce((s, l) => s + r[l.key], 0) : Math.max(...lines.map((l) => r[l.key])))), 0);
  const scale = ticks(top);
  const hi = scale[scale.length - 1];
  const inner = Math.max(w - pad.l - pad.r, 1);
  const slot = inner / rows.length;
  const X = (i) => pad.l + slot * (i + 0.5);
  const Y = (v) => pad.t + (1 - v / hi) * (height - pad.t - pad.b);
  const each = stacked ? 1 : solid.length;
  const bar = Math.max(Math.min((slot * 0.72 - 2 * (each - 1)) / each, maxBar), 2);
  const every = Math.max(1, Math.ceil(rows.length / Math.max(Math.floor(w / 44), 1)));
  const near = (e) => { const b = e.currentTarget.getBoundingClientRect(); const i = Math.floor((e.clientX - b.left - pad.l) / slot); setAt(i >= 0 && i < rows.length ? i : null); };
  const cap = (x, y, bw, h) => { const q = Math.min(4, bw / 2, h); return h <= 0 ? '' : `M${x} ${y + h}V${y + q}Q${x} ${y} ${x + q} ${y}H${x + bw - q}Q${x + bw} ${y} ${x + bw} ${y + q}V${y + h}Z`; };
  const cur = at !== null && at < rows.length ? rows[at] : null;
  const keys = (e) => { const go = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (go) { e.preventDefault(); setAt(Math.min(Math.max((at ?? (go > 0 ? -1 : rows.length)) + go, 0), rows.length - 1)); } if (e.key === 'Escape') setAt(null); };
  const extra = cur && more ? more(cur) : [];
  return (
    <div className="chart" ref={box} style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" tabIndex={0} aria-label={`${label}. Use the left and right arrow keys to read the values.`} aria-describedby={tipId} onPointerMove={near} onPointerDown={near} onPointerLeave={() => setAt(null)} onKeyDown={keys} onBlur={() => setAt(null)}>
          {scale.map((t) => <g key={t}><line x1={pad.l} x2={w - pad.r} y1={Y(t)} y2={Y(t)} stroke="#ffffff1f" /><text x={pad.l - 8} y={Y(t) + 4} textAnchor="end">{axis(t)}</text></g>)}
          {rows.map((r, i) => {
            const x0 = X(i) - (bar * each + 2 * (each - 1)) / 2;
            let base = 0;
            return (
              <g key={r.x} opacity={cur && at !== i ? 0.5 : 1}>
                {solid.map((l, n) => {
                  const v = r[l.key];
                  if (!stacked) return <path key={l.key} d={cap(x0 + n * (bar + 2), Y(v), bar, Y(0) - Y(v))} fill={l.color} />;
                  const y1 = Y(base + v); const h = Y(base) - y1; const gap = n > 0 && h > 3 ? 2 : 0; base += v;
                  const last = n === solid.length - 1 || Y(base) - Y(base + r[solid[n + 1].key]) < 0.5;
                  return last ? <path key={l.key} d={cap(x0, y1, bar, h - gap)} fill={l.color} /> : <rect key={l.key} x={x0} y={y1} width={bar} height={Math.max(h - gap, 0)} fill={l.color} />;
                })}
                {i % every === 0 && <text x={X(i)} y={height - 8} textAnchor="middle">{r.xLabel ?? r.x}</text>}
              </g>
            );
          })}
          {over && <g pointerEvents="none"><path d={rows.map((r, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(r[curve]).toFixed(1)}`).join('')} fill="none" stroke={over.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />{(rows.length <= 30 || cur) && rows.map((r, i) => (rows.length <= 30 || i === at) && <circle key={r.x} cx={X(i)} cy={Y(r[curve])} r={i === at ? 5 : 3.5} fill={over.color} stroke="#171a18" strokeWidth="1.5" />)}</g>}
        </svg>
      )}
      {cur && w > 0 && <Tip x={X(at)} w={w}><p>{cur.tip ?? cur.x}</p>{lines.map((l) => <div key={l.key}><i style={{ background: l.color }} /><span>{l.label}</span><b>{format(cur[l.key])}</b></div>)}{extra.map(([l, v]) => <div key={l}><i /><span>{l}</span><b>{format(v)}</b></div>)}</Tip>}
      <span className="sr" id={tipId} aria-live="polite">{cur ? `${cur.tip ?? cur.x}: ${[...lines.map((l) => [l.label, cur[l.key]]), ...extra].map(([l, v]) => `${l} ${format(v)}`).join(', ')}` : ''}</span>
    </div>
  );
}

// The same numbers as a table, for anyone who prefers reading them.
export function ChartTable({ head, rows, label = 'Show as a table' }) {
  return (
    <details className="as-table"><summary>{label}</summary><div className="table-box"><table className="table"><thead><tr>{head.map((h, i) => <th key={h} className={i ? 'r' : ''} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={head[i]} className={i ? 'r num' : ''}>{c}</td>)}</tr>)}</tbody></table></div></details>
  );
}
