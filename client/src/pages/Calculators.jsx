import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHead from '../components/PageHead.jsx';
import { sipFutureValue, stepUpSip, lumpsumFutureValue, goalSip, swp, crorepati, stp, emi } from '../lib/calc.js';
import { rupees, compact } from '../lib/format.js';

function Slider({ label, value, set, min, max, step = 1, prefix = '', suffix = '' }) {
  return (
    <div className="slider-row">
      <div className="top">
        <span>{label}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {prefix}
          <input type="number" value={value} min={min} max={max} step={step} onChange={(e) => set(Math.min(max, Math.max(min, Number(e.target.value) || 0)))} />
          {suffix}
        </span>
      </div>
      <input type="range" value={value} min={min} max={max} step={step} onChange={(e) => set(Number(e.target.value))} />
    </div>
  );
}

function Donut({ a, b }) {
  const total = a + b || 1;
  const C = 2 * Math.PI * 42;
  const share = Math.max(0, a / total);
  return (
    <svg viewBox="0 0 100 100" width="150" height="150" style={{ margin: '0 auto 1rem' }}>
      <circle cx="50" cy="50" r="42" fill="none" stroke="#e9c46a" strokeWidth="14" />
      <circle cx="50" cy="50" r="42" fill="none" stroke="#11694a" strokeWidth="14" strokeDasharray={`${share * C} ${C}`} transform="rotate(-90 50 50)" />
    </svg>
  );
}

function Result({ rows, big, bigLabel, invested, gain, cta = true }) {
  return (
    <div className="card">
      {invested != null && <Donut a={invested} b={Math.max(gain, 0)} />}
      {invested != null && (
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', fontSize: '0.8rem', marginBottom: '1rem' }}>
          <span><span style={{ color: '#11694a' }}>●</span> Invested</span>
          <span><span style={{ color: '#e9c46a' }}>●</span> Est. gains</span>
        </div>
      )}
      <div className="small muted">{bigLabel}</div>
      <div className="result-big">{big}</div>
      <div style={{ marginTop: '1rem' }}>
        {rows.map(([k, v]) => <div className="kv" key={k}><span>{k}</span><strong>{v}</strong></div>)}
      </div>
      {cta && <Link to="/mutual-funds" className="btn btn-primary btn-block" style={{ marginTop: '1.25rem' }}>Find a fund</Link>}
    </div>
  );
}

function SipCalc() {
  const [m, setM] = useState(10000); const [r, setR] = useState(12); const [y, setY] = useState(15);
  const res = sipFutureValue(m, r, y);
  return (
    <div className="calc">
      <div className="card">
        <Slider label="Monthly investment" value={m} set={setM} min={500} max={500000} step={500} prefix="₹" />
        <Slider label="Expected return (p.a.)" value={r} set={setR} min={1} max={30} step={0.5} suffix="%" />
        <Slider label="Time period" value={y} set={setY} min={1} max={40} suffix=" yrs" />
      </div>
      <Result bigLabel="Estimated value" big={compact(res.value)} invested={res.invested} gain={res.gain}
        rows={[['Total invested', rupees(res.invested)], ['Estimated gains', rupees(res.gain)]]} />
    </div>
  );
}

function StepUpCalc() {
  const [m, setM] = useState(10000); const [r, setR] = useState(12); const [y, setY] = useState(15); const [s, setS] = useState(10);
  const res = stepUpSip(m, r, y, s);
  const flat = sipFutureValue(m, r, y);
  return (
    <div className="calc">
      <div className="card">
        <Slider label="Starting monthly SIP" value={m} set={setM} min={500} max={500000} step={500} prefix="₹" />
        <Slider label="Annual step-up" value={s} set={setS} min={0} max={50} suffix="%" />
        <Slider label="Expected return (p.a.)" value={r} set={setR} min={1} max={30} step={0.5} suffix="%" />
        <Slider label="Time period" value={y} set={setY} min={1} max={40} suffix=" yrs" />
      </div>
      <Result bigLabel="Estimated value" big={compact(res.value)} invested={res.invested} gain={res.gain}
        rows={[['Total invested', rupees(res.invested)], ['Estimated gains', rupees(res.gain)], ['Extra vs. flat SIP', rupees(res.value - flat.value)]]} />
    </div>
  );
}

function LumpsumCalc() {
  const [a, setA] = useState(100000); const [r, setR] = useState(12); const [y, setY] = useState(10);
  const res = lumpsumFutureValue(a, r, y);
  return (
    <div className="calc">
      <div className="card">
        <Slider label="One-time investment" value={a} set={setA} min={1000} max={10000000} step={1000} prefix="₹" />
        <Slider label="Expected return (p.a.)" value={r} set={setR} min={1} max={30} step={0.5} suffix="%" />
        <Slider label="Time period" value={y} set={setY} min={1} max={40} suffix=" yrs" />
      </div>
      <Result bigLabel="Estimated value" big={compact(res.value)} invested={res.invested} gain={res.gain}
        rows={[['Invested', rupees(res.invested)], ['Estimated gains', rupees(res.gain)]]} />
    </div>
  );
}

function GoalCalc() {
  const [g, setG] = useState(2500000); const [y, setY] = useState(12); const [r, setR] = useState(12); const [inf, setInf] = useState(6);
  const res = goalSip(g, y, r, inf);
  return (
    <div className="calc">
      <div className="card">
        <Slider label="Goal amount (today's value)" value={g} set={setG} min={50000} max={50000000} step={50000} prefix="₹" />
        <Slider label="Years to goal" value={y} set={setY} min={1} max={40} suffix=" yrs" />
        <Slider label="Expected return (p.a.)" value={r} set={setR} min={1} max={30} step={0.5} suffix="%" />
        <Slider label="Inflation (p.a.)" value={inf} set={setInf} min={0} max={15} step={0.5} suffix="%" />
      </div>
      <Result bigLabel="Monthly SIP needed" big={rupees(res.monthly)}
        rows={[['Goal after inflation', compact(res.target)], ['Total you will invest', compact(res.invested)]]} />
    </div>
  );
}

function SwpCalc() {
  const [c, setC] = useState(5000000); const [w, setW] = useState(30000); const [r, setR] = useState(8); const [y, setY] = useState(20);
  const res = swp(c, w, r, y);
  return (
    <div className="calc">
      <div className="card">
        <Slider label="Corpus" value={c} set={setC} min={100000} max={100000000} step={100000} prefix="₹" />
        <Slider label="Monthly withdrawal" value={w} set={setW} min={1000} max={1000000} step={1000} prefix="₹" />
        <Slider label="Expected return (p.a.)" value={r} set={setR} min={1} max={20} step={0.5} suffix="%" />
        <Slider label="Time period" value={y} set={setY} min={1} max={40} suffix=" yrs" />
      </div>
      <Result bigLabel="Balance at the end" big={compact(res.balance)}
        rows={[['Total withdrawn', compact(res.withdrawn)], ['Corpus lasts', res.monthsLasted >= y * 12 ? `Full ${y} years` : `${Math.floor(res.monthsLasted / 12)} yrs ${res.monthsLasted % 12} mo`]]} />
    </div>
  );
}

function CrorepatiCalc() {
  const [t, setT] = useState(10000000); const [y, setY] = useState(20); const [r, setR] = useState(12); const [e, setE] = useState(0);
  const res = crorepati(t, y, r, e);
  return (
    <div className="calc">
      <div className="card">
        <Slider label="Target corpus" value={t} set={setT} min={1000000} max={500000000} step={500000} prefix="₹" />
        <Slider label="Years to reach it" value={y} set={setY} min={1} max={40} suffix=" yrs" />
        <Slider label="Expected return (p.a.)" value={r} set={setR} min={1} max={30} step={0.5} suffix="%" />
        <Slider label="Savings you already have" value={e} set={setE} min={0} max={50000000} step={50000} prefix="₹" />
      </div>
      <Result bigLabel="Monthly SIP needed" big={rupees(res.monthly)}
        rows={[['Target', compact(t)], ['Existing savings will grow to', compact(res.fvExisting)], ['Total you will invest', compact(res.invested)]]} />
    </div>
  );
}

function StpCalc() {
  const [l, setL] = useState(1000000); const [m, setM] = useState(50000); const [sr, setSr] = useState(6.5); const [tr, setTr] = useState(12); const [n, setN] = useState(20);
  const res = stp(l, m, sr, tr, n);
  return (
    <div className="calc">
      <div className="card">
        <Slider label="Lumpsum in source fund" value={l} set={setL} min={10000} max={50000000} step={10000} prefix="₹" />
        <Slider label="Monthly transfer" value={m} set={setM} min={1000} max={5000000} step={1000} prefix="₹" />
        <Slider label="Transfer period" value={n} set={setN} min={1} max={120} suffix=" months" />
        <Slider label="Source fund return (p.a.)" value={sr} set={setSr} min={1} max={15} step={0.5} suffix="%" />
        <Slider label="Target fund return (p.a.)" value={tr} set={setTr} min={1} max={30} step={0.5} suffix="%" />
      </div>
      <Result bigLabel="Total value at the end" big={compact(res.total)} invested={l} gain={res.total - l}
        rows={[['Left in source fund', rupees(res.source)], ['Value in target fund', rupees(res.target)], ['Total transferred', rupees(res.transferred)]]} />
    </div>
  );
}

function EmiCalc() {
  const [p, setP] = useState(2500000); const [r, setR] = useState(8.75); const [y, setY] = useState(20);
  const res = emi(p, r, y);
  return (
    <div className="calc">
      <div className="card">
        <Slider label="Loan amount" value={p} set={setP} min={10000} max={100000000} step={10000} prefix="₹" />
        <Slider label="Interest rate (p.a.)" value={r} set={setR} min={1} max={25} step={0.05} suffix="%" />
        <Slider label="Tenure" value={y} set={setY} min={1} max={30} suffix=" yrs" />
      </div>
      <Result bigLabel="Monthly EMI" big={rupees(res.emi)} invested={p} gain={res.interest} cta={false}
        rows={[['Total interest', rupees(res.interest)], ['Total payment', rupees(res.total)]]} />
    </div>
  );
}

const TABS = [
  ['sip', 'SIP', SipCalc], ['stepup', 'Step-up SIP', StepUpCalc], ['lumpsum', 'Lumpsum', LumpsumCalc], ['goal', 'Goal planner', GoalCalc],
  ['crorepati', 'Crorepati', CrorepatiCalc], ['swp', 'SWP', SwpCalc], ['stp', 'STP', StpCalc], ['emi', 'EMI', EmiCalc],
];

export default function Calculators() {
  const [params, setParams] = useSearchParams();
  const tab = Math.max(0, TABS.findIndex((t) => t[0] === params.get('tab')));
  const Comp = TABS[tab][2];
  return (
    <>
      <PageHead eyebrow="Plan your money" title="Investment calculators">
        See what regular investing could add up to. These are illustrations based on an assumed constant return, not a promise of returns.
      </PageHead>
      <section className="section-sm">
        <div className="container">
          <div className="seg" style={{ marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            {TABS.map(([id, t], i) => <button key={id} className={tab === i ? 'on' : ''} onClick={() => setParams({ tab: id }, { replace: true })}>{t}</button>)}
          </div>
          <Comp />
          <p className="small muted" style={{ marginTop: '1.25rem' }}>
            Mutual fund returns are market-linked and vary year to year. Calculations ignore taxes, exit loads and stamp duty.
          </p>
        </div>
      </section>
    </>
  );
}
