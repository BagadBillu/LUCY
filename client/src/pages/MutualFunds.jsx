import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHead from '../components/PageHead.jsx';
import { api } from '../api.js';

const CATEGORIES = ['Flexi Cap', 'Large Cap', 'Mid Cap', 'Small Cap', 'ELSS', 'Index', 'Hybrid', 'Liquid', 'Gilt', 'Gold'];

const isRegularGrowth = (n) => /regular/i.test(n) && /growth/i.test(n) && !/idcw|dividend|bonus/i.test(n);

export default function MutualFunds() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || 'Flexi Cap';
  const [input, setInput] = useState(q);
  const [all, setAll] = useState(false);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setInput(q);
    setLoading(true);
    setError('');
    api(`/funds/search?q=${encodeURIComponent(q)}`)
      .then(setList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q]);

  const shown = all ? list : list.filter((f) => isRegularGrowth(f.schemeName));

  return (
    <>
      <PageHead eyebrow="Fund explorer" title="Explore mutual funds">
        Search across schemes from every AMC. Live NAVs from AMFI data. Tap a fund to see its performance and invest.
      </PageHead>
      <section className="section-sm">
        <div className="container">
          <form
            className="card"
            style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}
            onSubmit={(e) => {
              e.preventDefault();
              if (input.trim().length >= 2) setParams({ q: input.trim() });
            }}
          >
            <input style={{ flex: '1 1 260px' }} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search by fund name or AMC, e.g. HDFC, Nifty 50, Small Cap" />
            <button className="btn btn-primary">Search</button>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', width: '100%' }}>
              {CATEGORIES.map((c) => (
                <button type="button" key={c} className={`btn btn-sm ${c === q ? 'btn-primary' : 'btn-outline'}`} onClick={() => setParams({ q: c })}>{c}</button>
              ))}
            </div>
          </form>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '1.5rem 0 0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span className="muted small">{loading ? 'Searching…' : `${shown.length} schemes for “${q}”`}</span>
            <label className="check" style={{ margin: 0 }}>
              <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />
              Show all plan types (Direct / IDCW)
            </label>
          </div>
          {!all && (
            <p className="small muted">
              Showing <strong>Regular – Growth</strong> plans, which are the plans available through a distributor. Direct plans have a lower expense ratio
              because no distributor commission is paid — see <Link to="/charges">Charges</Link>.
            </p>
          )}
          {error && <div className="alert alert-error">{error}</div>}
          <div className="card" style={{ padding: 0 }}>
            {loading ? (
              <div className="center" style={{ padding: '2rem' }}><span className="spinner" /></div>
            ) : shown.length === 0 ? (
              <p className="muted" style={{ padding: '1.5rem' }}>No schemes found. Try another search.</p>
            ) : (
              shown.map((f) => (
                <Link to={`/mutual-funds/${f.schemeCode}`} key={f.schemeCode} className="fund-row">
                  <div>
                    <strong>{f.schemeName}</strong>
                    <div className="small muted">AMFI code {f.schemeCode}</div>
                  </div>
                  <span className="btn btn-outline btn-sm">View</span>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>
    </>
  );
}
