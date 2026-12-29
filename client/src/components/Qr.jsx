import { useMemo } from 'react';
import makeQr from 'qrcode-generator';

// On the live website the code opens /app, which sends each phone to its own store.
// While testing on a computer (no public address yet) it opens the Play Store directly.
export const appLink = (site) => (!__DEMO__ && window.location.protocol === 'https:' ? `${window.location.origin}/app` : site.app.android);

export default function Qr({ text, size = 136, label, logo }) {
  const { path, n } = useMemo(() => {
    const qr = makeQr(0, logo ? 'H' : 'M');
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    let d = '';
    for (let y = 0; y < count; y += 1) for (let x = 0; x < count; x += 1) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    return { path: d, n: count };
  }, [text, logo]);
  const hole = Math.round(n * 0.2);
  const at = (n - hole) / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${n} ${n}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={n} height={n} fill="#fff" /><path d={path} fill="#000" />
      {logo && <><rect x={at} y={at} width={hole} height={hole} fill="#fff" /><g shapeRendering="auto" transform={`translate(${at + hole * 0.06} ${at + hole * 0.06}) scale(${(hole * 0.88) / 64})`}><Leaves /></g></>}
    </svg>
  );
}

// The three leaves from the logo, drawn as shapes so they stay sharp at any size.
export const Leaves = () => (
  <g>
    <path fill="#8cb43f" d="M31 60C22 48 20 30 33 6c12 16 13 36 3 47Z" transform="translate(-1 -5) scale(.98)" />
    <path fill="#8cb43f" d="M29 58C24 44 14 34 1 31c0 16 9 27 28 29Z" />
    <path fill="#5f8631" d="M32 60c1-22 11-36 31-42 1 24-9 40-31 43Z" />
    <path fill="none" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" d="M31.500 58C31 44 32 32 33 20M30 58c-4-9-10-16-18-20M33 59c4-13 11-22 20-29" opacity=".85" />
  </g>
);
