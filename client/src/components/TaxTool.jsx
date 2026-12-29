// Income tax: the new and the old regime side by side. Rules: shared/tax.js
import { useMemo, useState } from 'react';
import { LIMITS, TAX_YEAR, compareRegimes } from '@shared/tax.js';
import { rupees } from '../lib/format.js';
import { Legend, GREEN, WHITE } from './Charts.jsx';
import Slider from './Slider.jsx';
import ToolHead from './ToolHead.jsx';

const FIELDS = [
  ['salary', 'Yearly salary before tax (₹)', 1200000, 100000000, 10000, 5000000],
  ['otherIncome', 'Other income: interest, rent… (₹)', 0, 100000000, 5000, 2000000],
  ['sec80C', 'Section 80C: PF, ELSS, LIC, tuition fees (₹)', 0, LIMITS.sec80C, 1000],
  ['sec80D', 'Section 80D: health insurance (₹)', 0, LIMITS.sec80D, 500],
  ['nps', 'Extra NPS contribution, 80CCD(1B) (₹)', 0, LIMITS.nps, 500],
  ['homeLoanInterest', 'Home loan interest, own house (₹)', 0, LIMITS.homeLoanInterest, 1000],
  ['hra', 'HRA exemption (₹)', 0, 20000000, 1000, 1000000],
];
const AGES = [['below60', 'Below 60'], ['senior', '60 to 79'], ['superSenior', '80 or above']];
const NOTES = [
  `An estimate for a person living in India, for the tax year ${TAX_YEAR} (April 2026 to March 2027). It covers salary, interest, rent and similar income, not capital gains, business income or lottery winnings.`,
  'Deductions count in the old regime only and are limited as the law allows: 80C ₹1,50,000, 80D up to ₹1,00,000 (depends on the ages in your family), extra NPS ₹50,000, home loan interest ₹2,00,000. Your employer or a chartered accountant can confirm the final figure.',
];

export default function TaxTool({ tool }) {
  const [v, setV] = useState({ ...Object.fromEntries(FIELDS.map(([k, , start]) => [k, start])), ageGroup: 'below60' });
  const r = useMemo(() => compareRegimes(v), [v]);
  const sides = [['New Regime', r.new], ['Old Regime', r.old]];
  const lines = [
    ['Total income', () => r.gross],
    ['Standard deduction', (s) => -s.standardDeduction],
    ['Other deductions', (s) => -s.deductions],
    ['Taxable income', (s) => s.taxableIncome, 'sum'],
    ['Tax by slab', (s) => s.basic],
    ['Rebate', (s) => -s.rebate],
    ['Surcharge', (s) => s.surcharge],
    ['Health and education cess (4%)', (s) => s.cess],
    ['Total tax for the year', (s) => s.total, 'sum'],
  ];
  const best = r.better === 'same' ? (r.new.total ? 'Both regimes cost the same.' : 'No tax in either regime.') : `The ${r.better} regime saves you ${rupees(r.saving)} a year.`;
  const top = Math.max(r.new.total, r.old.total);
  const least = r.better === 'old' ? r.old : r.new;
  const report = () => ({
    title: 'Income Tax Calculator', subtitle: `Tax year ${TAX_YEAR}`, market: false, notes: NOTES,
    parts: [
      { type: 'pairs', columns: [{ title: 'Your inputs', rows: [['Age', AGES.find(([k]) => k === v.ageGroup)[1]], ...FIELDS.map(([k, label]) => [label, rupees(v[k])])] }, { title: 'Result', rows: [['Tax in the new regime', rupees(r.new.total)], ['Tax in the old regime', rupees(r.old.total)], [best, '']] }] },
      { type: 'table', title: 'How it is worked out', head: ['', 'New Regime', 'Old Regime'], rows: lines.map(([l, f]) => [l, rupees(f(r.new)), rupees(f(r.old))]) },
    ],
  });
  return (
    <>
      <ToolHead tool={tool} report={report} />
      <div className="tool-grid">
        <div className="tool-card tool-in">
          <div className="tool-fields">
            <fieldset className="tool-age"><legend>Your age</legend><div>{AGES.map(([k, label]) => <button key={k} type="button" aria-pressed={v.ageGroup === k} onClick={() => setV({ ...v, ageGroup: k })}>{label}</button>)}</div></fieldset>
            {FIELDS.map(([k, label, , max, step, slide]) => <Slider key={k} label={label} money min={0} max={max} step={step} slide={slide} value={v[k]} onChange={(n) => setV({ ...v, [k]: n })} />)}
          </div>
        </div>
        <div className="tool-side">
          <div className="tool-card tool-chart tax-top">
            <h3>Total Tax, {TAX_YEAR}</h3>
            <div className="tax-bars">
              {sides.map(([name, s], i) => <div key={name}><span>{name}</span><div><i style={{ width: `${top ? Math.max((s.total / top) * 100, s.total ? 1 : 0) : 0}%`, background: i ? WHITE : GREEN }} /></div><b>{rupees(s.total)}</b></div>)}
            </div>
            <p className="tax-best" aria-live="polite">{best}</p>
            <p className="soft small tc">{least.total ? `That is about ${rupees(least.total / 12)} a month, or ${((least.total / r.gross) * 100).toFixed(1)}% of your income.` : 'You would have no income tax to pay.'}</p>
            <Legend items={[{ label: 'New Regime', color: GREEN }, { label: 'Old Regime', color: WHITE }]} />
          </div>
          <div className="tool-card tax-table">
            <table><caption>How it is worked out</caption><thead><tr><th scope="col"><span className="sr">Step</span></th><th scope="col">New Regime</th><th scope="col">Old Regime</th></tr></thead><tbody>{lines.map(([l, f, cls]) => <tr key={l} className={cls}><th scope="row">{l}</th><td>{rupees(f(r.new))}</td><td>{rupees(f(r.old))}</td></tr>)}</tbody></table>
          </div>
        </div>
      </div>
      <div className="tool-note">{NOTES.map((n) => <p key={n}>{n}</p>)}</div>
    </>
  );
}
