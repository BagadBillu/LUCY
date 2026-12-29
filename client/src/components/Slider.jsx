// A number box and a slider that always show the same value. `slide`: where the slider ends
// when larger numbers are allowed only by typing them, so that normal amounts are easy to set.
import { useId, useState } from 'react';
import { number } from '@shared/money.js';

export function NumberBox({ value, onChange, min, max, step = 1, money, className = 'num-box', ...rest }) {
  const [draft, setDraft] = useState(null);
  const whole = Number.isInteger(step);
  const read = (t) => { const s = String(t).replace(/[^\d.]/g, ''); const n = Number(s); return s === '' || !Number.isFinite(n) ? null : whole ? Math.round(n) : Math.round(n * 100) / 100; };
  const typed = draft === null ? null : read(draft);
  const wrong = draft !== null && (typed === null || typed < min || typed > max);
  const finish = () => { if (typed !== null) onChange(Math.min(Math.max(typed, min), max)); setDraft(null); };
  return (
    <>
      <input {...rest} className={className} inputMode={whole ? 'numeric' : 'decimal'} autoComplete="off" value={draft ?? (money ? number(value) : value)} aria-invalid={wrong || undefined}
        onFocus={(e) => e.target.select()} onChange={(e) => { setDraft(e.target.value); const n = read(e.target.value); if (n !== null && n >= min && n <= max) onChange(n); }}
        onBlur={finish} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); finish(); } }} />
      {wrong && <span className="range-tip" role="status">{money ? number(min) : min} to {money ? number(max) : max}</span>}
    </>
  );
}

export default function Slider({ label, value, onChange, min, max, step = 1, money, unit, hint, boxClass, slide }) {
  const id = useId();
  const end = Math.min(slide ?? max, max);
  const fill = end > min ? ((value - min) / (end - min)) * 100 : 0;
  const says = `${money ? 'Rs. ' : ''}${number(value, Number.isInteger(value) ? 0 : 2)}${unit ? ` ${unit}` : ''}`;
  return (
    <div className="slider">
      <div className="slider-top"><label htmlFor={id}>{label}</label><div className="slider-box"><NumberBox id={id} value={value} onChange={onChange} min={min} max={max} step={step} money={money} className={`num-box ${boxClass || ''} ${money ? 'wide' : ''}`} /></div></div>
      <input type="range" className="range" style={{ '--fill': `${Math.min(Math.max(fill, 0), 100)}%` }} min={min} max={end} step={step} value={Math.min(value, end)} aria-label={`${label} slider`} aria-valuetext={says} onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
