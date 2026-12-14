import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useApp } from '../components/AppContext.jsx';
import { rupees, rupees2, pct, fmtDate } from '../lib/format.js';

const STATUS = {
  ALLOTTED: ['pill', 'Allotted'], PAYMENT_PENDING: ['pill pill-gold', 'Payment pending'], PAYMENT_FAILED: ['pill pill-red', 'Payment failed'],
  ACTIVE: ['pill', 'Active'], CANCELLED: ['pill pill-grey', 'Cancelled'], CREATED: ['pill pill-grey', 'Created'],
};
const Status = ({ s }) => <span className={(STATUS[s] || ['pill pill-grey'])[0]}>{(STATUS[s] || [, s])[1]}</span>;

export default function Dashboard() {
  const { user } = useApp();
  const [data, setData] = useState(null);
  const [investor, setInvestor] = useState(undefined);
  const [navs, setNavs] = useState({});
  const [error, setError] = useState('');

  const load = () => api('/orders').then(setData).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    api('/investor').then((d) => setInvestor(d.investor)).catch(() => setInvestor(null));
  }, []);
  useEffect(() => {
    data?.holdings.forEach((h) =>
      api(`/funds/${h.schemeCode}`).then((f) => setNavs((n) => ({ ...n, [h.schemeCode]: Number(f.data[0]?.nav) }))).catch(() => {})
    );
  }, [data]);

  async function cancelSip(id) {
    if (!confirm('Cancel this SIP? Future instalments will stop. Units already bought stay invested.')) return;
    try { await api(`/orders/sips/${id}/cancel`, { method: 'POST' }); load(); } catch (e) { setError(e.message); }
  }

  if (!data) return <div className="container section center">{error ? <div className="alert alert-error">{error}</div> : <span className="spinner" />}</div>;

  const holdings = data.holdings.map((h) => ({ ...h, value: navs[h.schemeCode] && h.units ? h.units * navs[h.schemeCode] : null }));
  const invested = holdings.reduce((s, h) => s + h.invested, 0);
  const valued = holdings.every((h) => h.value != null);
  const current = valued ? holdings.reduce((s, h) => s + h.value, 0) : null;
  const activeSips = data.sips.filter((s) => s.status === 'ACTIVE');

  return (
    <section className="section-sm">
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <div className="eyebrow">My portfolio</div>
            <h1 style={{ fontSize: '2rem', margin: 0 }}>Hello, {user.name.split(' ')[0]}</h1>
          </div>
          <Link to="/invest" className="btn btn-primary">+ Invest more</Link>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        {investor === null && <div className="alert alert-info">Complete your investor profile to start investing. <Link to="/invest">Do it now →</Link></div>}

        <div className="grid grid-4">
          <div className="card"><div className="small muted">Invested</div><div className="stat">{rupees(invested)}</div></div>
          <div className="card"><div className="small muted">Current value</div><div className="stat">{current != null ? rupees(current) : '—'}</div></div>
          <div className="card"><div className="small muted">Gain</div><div className="stat" style={{ color: current != null && current < invested ? 'var(--red)' : undefined }}>{current != null && invested ? pct(((current - invested) / invested) * 100) : '—'}</div></div>
          <div className="card"><div className="small muted">Active SIPs</div><div className="stat">{activeSips.length}</div><div className="small muted">{rupees(activeSips.reduce((s, x) => s + x.amount, 0))}/month</div></div>
        </div>

        <h2 style={{ marginTop: '2.5rem' }}>Holdings</h2>
        <div className="card table-wrap" style={{ padding: 0 }}>
          {holdings.length === 0 ? <p className="muted" style={{ padding: '1.25rem' }}>No holdings yet.</p> : (
            <table>
              <thead><tr><th>Fund</th><th className="num">Units</th><th className="num">Invested</th><th className="num">Latest NAV</th><th className="num">Value</th></tr></thead>
              <tbody>{holdings.map((h) => (
                <tr key={h.schemeCode}>
                  <td><Link to={`/mutual-funds/${h.schemeCode}`}>{h.schemeName}</Link></td>
                  <td className="num">{h.units || '—'}</td><td className="num">{rupees2(h.invested)}</td>
                  <td className="num">{rupees2(navs[h.schemeCode])}</td><td className="num">{rupees2(h.value)}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </div>

        <h2 style={{ marginTop: '2.5rem' }}>SIPs</h2>
        <div className="card table-wrap" style={{ padding: 0 }}>
          {data.sips.length === 0 ? <p className="muted" style={{ padding: '1.25rem' }}>No SIPs yet. <Link to="/invest?type=SIP">Start one →</Link></p> : (
            <table>
              <thead><tr><th>Fund</th><th className="num">Amount</th><th>Date</th><th>Exchange</th><th>Status</th><th /></tr></thead>
              <tbody>{data.sips.map((s) => (
                <tr key={s.id}>
                  <td>{s.schemeName}<div className="small muted">Reg. {s.exchangeSipRegNo} · from {s.startDate}</div></td>
                  <td className="num">{rupees(s.amount)}</td><td>Day {s.sipDay}</td><td>{s.exchange}</td><td><Status s={s.status} /></td>
                  <td>{s.status === 'ACTIVE' && <button className="btn btn-ghost btn-sm" onClick={() => cancelSip(s.id)}>Cancel</button>}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </div>

        <h2 style={{ marginTop: '2.5rem' }}>Orders</h2>
        <div className="card table-wrap" style={{ padding: 0 }}>
          {data.orders.length === 0 ? <p className="muted" style={{ padding: '1.25rem' }}>No orders yet.</p> : (
            <table>
              <thead><tr><th>Date</th><th>Fund</th><th className="num">Amount</th><th className="num">Stamp duty</th><th>Exchange</th><th>Status</th></tr></thead>
              <tbody>{data.orders.map((o) => (
                <tr key={o.id}>
                  <td>{fmtDate(o.createdAt)}</td><td>{o.schemeName}<div className="small muted">{o.exchangeOrderNo}</div></td>
                  <td className="num">{rupees2(o.amount)}</td><td className="num">{rupees2(o.stampDuty)}</td><td>{o.exchange}</td>
                  <td><Status s={o.status} />{o.status === 'PAYMENT_PENDING' && o.paymentUrl && <> <Link className="small" to={o.paymentUrl}>Pay</Link></>}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
