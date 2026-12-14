import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import NavChart from '../components/NavChart.jsx';
import { api } from '../api.js';
import { cagr } from '../lib/calc.js';
import { parseNavDate, pct, rupees2, fmtDate } from '../lib/format.js';
import { RISK_LINE } from '../config/site.js';

const RANGES = [['1M', 1 / 12], ['6M', 0.5], ['1Y', 1], ['3Y', 3], ['5Y', 5]];

function navOnOrBefore(data, date) {
  return data.find((d) => parseNavDate(d.date) <= date);
}

export default function FundDetail() {
  const { code } = useParams();
  const [fund, setFund] = useState(null);
  const [error, setError] = useState('');
  const [range, setRange] = useState('1Y');

  useEffect(() => {
    setFund(null);
    api(`/funds/${code}`).then(setFund).catch((e) => setError(e.message));
  }, [code]);

  const returns = useMemo(() => {
    if (!fund?.data?.length) return {};
    const latest = fund.data[0];
    const t = parseNavDate(latest.date);
    const out = {};
    for (const [k, yrs] of RANGES) {
      const past = new Date(t);
      past.setMonth(past.getMonth() - Math.round(yrs * 12));
      const p = navOnOrBefore(fund.data, past);
      if (!p) continue;
      const abs = (Number(latest.nav) / Number(p.nav) - 1) * 100;
      out[k] = yrs >= 1 ? cagr(Number(p.nav), Number(latest.nav), yrs) : abs;
    }
    return out;
  }, [fund]);

  const chartData = useMemo(() => {
    if (!fund?.data?.length) return [];
    const yrs = RANGES.find((r) => r[0] === range)[1];
    const cutoff = parseNavDate(fund.data[0].date);
    cutoff.setMonth(cutoff.getMonth() - Math.round(yrs * 12));
    return fund.data.filter((d) => parseNavDate(d.date) >= cutoff);
  }, [fund, range]);

  if (error) return <div className="container section"><div className="alert alert-error">{error}</div><Link to="/mutual-funds">← Back to funds</Link></div>;
  if (!fund) return <div className="container section center"><span className="spinner" /></div>;

  const { meta, data } = fund;
  const latest = data[0];
  const prev = data[1];
  const dayChange = prev ? (Number(latest.nav) / Number(prev.nav) - 1) * 100 : null;

  return (
    <section className="section-sm">
      <div className="container">
        <Link to="/mutual-funds" className="small">← All funds</Link>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1.5rem', flexWrap: 'wrap', margin: '1rem 0 1.5rem' }}>
          <div style={{ maxWidth: 720 }}>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
              <span className="pill">{meta.fund_house}</span>
              {meta.scheme_category && <span className="pill pill-gold">{meta.scheme_category}</span>}
            </div>
            <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)' }}>{meta.scheme_name}</h1>
            <p className="muted small">AMFI code {meta.scheme_code}{meta.isin_growth ? ` · ISIN ${meta.isin_growth}` : ''}</p>
          </div>
          <div className="card" style={{ minWidth: 260 }}>
            <div className="small muted">NAV as on {fmtDate(parseNavDate(latest.date))}</div>
            <div className="stat">{rupees2(Number(latest.nav))}</div>
            {dayChange != null && <div className="small" style={{ color: dayChange >= 0 ? 'var(--green-700)' : 'var(--red)' }}>{pct(dayChange)} vs previous NAV</div>}
            <div style={{ display: 'grid', gap: '0.5rem', marginTop: '1rem' }}>
              <Link to={`/invest?scheme=${meta.scheme_code}&type=SIP`} className="btn btn-primary">Start SIP</Link>
              <Link to={`/invest?scheme=${meta.scheme_code}&type=LUMPSUM`} className="btn btn-outline">Invest lumpsum</Link>
            </div>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0 }}>NAV history</h3>
            <div className="seg">
              {RANGES.map(([k]) => <button key={k} className={range === k ? 'on' : ''} onClick={() => setRange(k)}>{k}</button>)}
            </div>
          </div>
          <NavChart data={chartData} />
        </div>

        <div className="grid grid-4" style={{ marginTop: '1.25rem' }}>
          {RANGES.map(([k, y]) => (
            <div className="card" key={k}>
              <div className="small muted">{k} return {y >= 1 ? '(CAGR)' : '(absolute)'}</div>
              <div className="stat" style={{ fontSize: '1.5rem', color: returns[k] == null ? 'var(--muted)' : returns[k] >= 0 ? 'var(--green-700)' : 'var(--red)' }}>{pct(returns[k])}</div>
            </div>
          )).slice(1)}
        </div>

        <div className="card" style={{ marginTop: '1.25rem' }}>
          <h3>Before you invest</h3>
          <ul className="muted small">
            <li>Read the Scheme Information Document (SID) and Key Information Memorandum (KIM) on the fund house&apos;s website.</li>
            <li>Check the scheme&apos;s riskometer, expense ratio and exit load on the AMC factsheet.</li>
            <li>Stamp duty of 0.005% applies on purchases. Our trail commission is shown at checkout — see <Link to="/charges">Charges</Link>.</li>
            <li>Returns shown are computed from published NAVs. Past performance may or may not be sustained in future.</li>
          </ul>
          <p className="small"><strong>{RISK_LINE}</strong></p>
        </div>
      </div>
    </section>
  );
}
