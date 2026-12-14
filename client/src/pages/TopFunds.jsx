import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHead from '../components/PageHead.jsx';
import { api } from '../api.js';
import { pct, rupees2 } from '../lib/format.js';

const CATS = ['Flexi Cap', 'Large Cap', 'Mid Cap', 'Small Cap', 'ELSS', 'Large & Mid Cap', 'Multi Cap', 'Balanced Advantage', 'Aggressive Hybrid', 'Nifty 50 Index', 'Liquid', 'Short Duration'];

const Ret = ({ v }) => <td className="num" style={{ color: v == null ? 'var(--muted)' : v >= 0 ? 'var(--green-700)' : 'var(--red)' }}>{pct(v)}</td>;

export default function TopFunds() {
  const [params, setParams] = useSearchParams();
  const cat = params.get('category') || CATS[0];
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setRows(null);
    setError('');
    api(`/funds/top?category=${encodeURIComponent(cat)}`).then(setRows).catch((e) => setError(e.message));
  }, [cat]);

  return (
    <>
      <PageHead eyebrow="Tools" title="Top funds by category">
        Regular-plan funds ranked by their 3-year annualised return, calculated from official NAVs.
      </PageHead>
      <section className="section-sm">
        <div className="container">
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
            {CATS.map((c) => (
              <button key={c} className={`btn btn-sm ${c === cat ? 'btn-primary' : 'btn-outline'}`} onClick={() => setParams({ category: c })}>{c}</button>
            ))}
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="card table-wrap" style={{ padding: 0 }}>
            {!rows ? (
              <div className="center" style={{ padding: '2rem' }}><span className="spinner" /><p className="small muted">Calculating returns…</p></div>
            ) : rows.length === 0 ? (
              <p className="muted" style={{ padding: '1.25rem' }}>No funds found for this category.</p>
            ) : (
              <table>
                <thead><tr><th>#</th><th>Fund</th><th className="num">NAV</th><th className="num">1Y</th><th className="num">3Y CAGR</th><th className="num">5Y CAGR</th><th /></tr></thead>
                <tbody>
                  {rows.map((f, i) => (
                    <tr key={f.schemeCode}>
                      <td>{i + 1}</td>
                      <td><Link to={`/mutual-funds/${f.schemeCode}`}>{f.schemeName}</Link><div className="small muted">{f.fundHouse}</div></td>
                      <td className="num">{rupees2(f.nav)}</td>
                      <Ret v={f.r1} /><Ret v={f.r3} /><Ret v={f.r5} />
                      <td><Link to={`/invest?scheme=${f.schemeCode}&type=SIP`} className="btn btn-outline btn-sm">Invest</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <p className="small muted" style={{ marginTop: '1rem' }}>
            Ranking is by past returns only and matches funds by name. It is not a recommendation. Past performance may or may not be sustained in
            future. Consider risk, expense ratio, fund manager and your own goals before investing.
          </p>
        </div>
      </section>
    </>
  );
}
