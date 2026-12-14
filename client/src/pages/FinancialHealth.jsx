import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHead from '../components/PageHead.jsx';
import { rupees } from '../lib/format.js';

function Num({ label, value, set, hint }) {
  return (
    <div className="field">
      <label>{label}</label>
      <input type="number" min="0" value={value} onChange={(e) => set(Math.max(0, Number(e.target.value) || 0))} />
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

export default function FinancialHealth() {
  const [income, setIncome] = useState(80000);
  const [expenses, setExpenses] = useState(45000);
  const [emis, setEmis] = useState(10000);
  const [sip, setSip] = useState(10000);
  const [emergency, setEmergency] = useState(150000);
  const [lifeCover, setLifeCover] = useState(5000000);
  const [healthCover, setHealthCover] = useState(500000);

  const annual = income * 12;
  const checks = [
    { name: 'Emergency fund', ok: emergency >= expenses * 6, warn: emergency >= expenses * 3,
      msg: `You have ${(emergency / (expenses || 1)).toFixed(1)} months of expenses. Aim for at least 6 (${rupees(expenses * 6)}).` },
    { name: 'Debt burden', ok: emis <= income * 0.3, warn: emis <= income * 0.45,
      msg: `EMIs take ${((emis / (income || 1)) * 100).toFixed(0)}% of income. Keep it under 30%.` },
    { name: 'Savings rate', ok: sip >= income * 0.2, warn: sip >= income * 0.1,
      msg: `You invest ${((sip / (income || 1)) * 100).toFixed(0)}% of income. Aim for 20% or more.` },
    { name: 'Life insurance', ok: lifeCover >= annual * 10, warn: lifeCover >= annual * 5,
      msg: `Cover is ${(lifeCover / (annual || 1)).toFixed(1)}× annual income. A common rule of thumb is 10× or more (${rupees(annual * 10)}).` },
    { name: 'Health insurance', ok: healthCover >= 1000000, warn: healthCover >= 500000,
      msg: `Family health cover of ${rupees(healthCover)}. ₹10 lakh or more is commonly suggested for a family.` },
    { name: 'Monthly surplus', ok: income - expenses - emis - sip >= 0, warn: false,
      msg: income - expenses - emis - sip >= 0 ? `You have ${rupees(income - expenses - emis - sip)} left each month.` : `You are short by ${rupees(-(income - expenses - emis - sip))} each month.` },
  ];
  const score = Math.round((checks.reduce((s, c) => s + (c.ok ? 2 : c.warn ? 1 : 0), 0) / (checks.length * 2)) * 100);

  return (
    <>
      <PageHead eyebrow="Tools" title="Financial health check">Six quick checks on safety, debt, savings and protection.</PageHead>
      <section className="section-sm">
        <div className="container calc">
          <div className="card grid grid-2" style={{ gap: '0 1.25rem' }}>
            <Num label="Monthly take-home income (₹)" value={income} set={setIncome} />
            <Num label="Monthly household expenses (₹)" value={expenses} set={setExpenses} hint="Excluding EMIs and investments" />
            <Num label="Monthly EMIs (₹)" value={emis} set={setEmis} />
            <Num label="Monthly SIPs / investments (₹)" value={sip} set={setSip} />
            <Num label="Emergency savings (₹)" value={emergency} set={setEmergency} hint="Savings account, FD, liquid funds" />
            <Num label="Life insurance cover (₹)" value={lifeCover} set={setLifeCover} hint="Sum assured of term / life plans" />
            <Num label="Health insurance cover (₹)" value={healthCover} set={setHealthCover} hint="Family floater + individual" />
          </div>
          <div className="card">
            <div className="small muted">Your score</div>
            <div className="result-big" style={{ color: score >= 75 ? 'var(--green-700)' : score >= 45 ? 'var(--gold-700)' : 'var(--red)' }}>{score} / 100</div>
            {checks.map((c) => (
              <div key={c.name} style={{ padding: '0.6rem 0', borderBottom: '1px dashed var(--line)' }}>
                <span className={c.ok ? 'pill' : c.warn ? 'pill pill-gold' : 'pill pill-red'}>{c.ok ? 'Good' : c.warn ? 'Improve' : 'Act now'}</span>{' '}
                <strong>{c.name}</strong>
                <div className="small muted">{c.msg}</div>
              </div>
            ))}
            <Link to="/contact" className="btn btn-primary btn-block" style={{ marginTop: '1rem' }}>Discuss with us</Link>
            <p className="small muted" style={{ marginTop: '0.75rem' }}>Rules of thumb for general guidance only.</p>
          </div>
        </div>
      </section>
    </>
  );
}
