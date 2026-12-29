// One page for all slider calculators. Questions, limits and formulas: shared/tools.js
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { calculatorByPath } from '@shared/content/calculators.js';
import { PAST_LINE, RISK_LINE } from '@shared/site.js';
import { TOOLS, fieldsFor, startValues, tidy } from '@shared/tools.js';
import { number, rupees } from '../lib/format.js';
import { Bars, ChartTable, Donut, GREEN, Legend, WHITE } from '../components/Charts.jsx';
import Slider from '../components/Slider.jsx';
import TaxTool from '../components/TaxTool.jsx';
import ToolHead from '../components/ToolHead.jsx';
import { Banner } from '../components/ui.jsx';
import NotFound from './NotFound.jsx';

const COLOR = { green: GREEN, white: WHITE };
const paint = (items) => items.map((i) => ({ ...i, color: COLOR[i.color] }));
const NO_MARKET = new Set(['emi', 'life']);
const fill = ([text, amount]) => { const [a, b] = text.split('{}'); return b === undefined ? a : <>{a}<b>{rupees(amount)}</b>{b}</>; };

export function Results({ rows }) {
  return <dl className="tool-out" aria-live="polite">{rows.map(([label, n]) => <div key={label}><dt>{label}</dt><dd>{typeof n === 'number' ? rupees(n) : n}</dd></div>)}</dl>;
}

function Slides({ tool }) {
  const t = TOOLS[tool.key];
  const [raw, setRaw] = useState(() => startValues(t));
  const v = useMemo(() => tidy(t, raw), [t, raw]);
  const r = useMemo(() => t.run(v), [t, v]);
  const fields = fieldsFor(t, v);
  const { chart, pie } = r;
  const lines = paint(chart.lines);
  const more = (row) => [...(chart.total ? [[chart.total, lines.reduce((s, l) => s + row[l.key], 0)]] : []), ...(chart.extra || []).map(([key, label]) => [label, row[key]])];
  const head = [chart.xName, ...lines.map((l) => l.label), ...more(chart.rows[0]).map(([l]) => l)];
  const table = chart.rows.map((row) => [row.x, ...lines.map((l) => rupees(row[l.key])), ...more(row).map(([, n]) => rupees(n))]);
  const report = () => ({
    title: tool.title, subtitle: tool.subtitle, market: !NO_MARKET.has(tool.key), notes: [t.note],
    parts: [
      { type: 'pairs', columns: [{ title: 'Your inputs', rows: fields.map((f) => [f.label, f.money ? rupees(v[f.key]) : number(v[f.key], Number.isInteger(v[f.key]) ? 0 : 1)]) }, { title: 'Results', rows: r.rows.map(([l, n]) => [l, rupees(n)]) }] },
      { type: 'bars', ...chart },
      { type: 'table', title: `${chart.xName} by ${chart.xName.toLowerCase()}`, head, rows: table },
    ],
  });
  return (
    <>
      <ToolHead tool={tool} report={report} />
      <div className={`tool-grid ${tool.group}`}>
        <div className="tool-card tool-in">
          <div className="tool-fields">{fields.map((f) => <Slider key={f.key} label={f.label} hint={f.hint} unit={f.unit} money={f.money} min={f.min} max={f.max} slide={f.slide} step={f.step} value={v[f.key]} onChange={(n) => setRaw({ ...raw, [f.key]: n })} />)}</div>
          <Results rows={r.rows} />
          {r.says && <p className="tool-says">{fill(r.says)}</p>}
        </div>
        <div className="tool-side">
          <figure className="tool-card tool-chart"><figcaption>{pie.title}</figcaption><Donut parts={paint(pie.parts)} size={200} ring={40} format={rupees} label={pie.title} /><Legend items={paint(pie.parts)} /></figure>
          <figure className="tool-card tool-chart"><figcaption>{chart.title}</figcaption><Bars rows={chart.rows.map((x) => ({ ...x, tip: `${chart.xName} ${x.x}` }))} lines={lines} stacked={chart.kind === 'stack'} curve={chart.kind === 'used' ? 'balance' : undefined} more={more} format={rupees} maxBar={chart.kind === 'pair' ? 24 : 42} height={290} label={chart.title} /><Legend items={chart.kind === 'stack' ? [...lines].reverse() : lines} /></figure>
        </div>
      </div>
      <ChartTable head={head} rows={table} label={`Show all numbers, ${chart.xName.toLowerCase()} by ${chart.xName.toLowerCase()}`} />
      <div className="tool-note"><p>{t.note}</p>{!NO_MARKET.has(tool.key) && <p>{RISK_LINE} {PAST_LINE}</p>}</div>
    </>
  );
}

export default function Calculator() {
  const { slug } = useParams();
  const path = `/tools/calculators/${slug}`;
  if (!Object.hasOwn(calculatorByPath, path)) return <NotFound />;
  const tool = calculatorByPath[path];
  return (
    <>
      <Banner title={tool.title} />
      <section className="inner tool"><div className="wrap stack g8">{tool.key === 'tax' ? <TaxTool tool={tool} /> : <Slides key={tool.key} tool={tool} />}</div></section>
    </>
  );
}
