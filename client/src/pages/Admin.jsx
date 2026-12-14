import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api.js';
import { useApp } from '../components/AppContext.jsx';
import { rupees, rupees2, fmtDate } from '../lib/format.js';

const TABS = ['Enquiries', 'Clients', 'Orders', 'SIPs'];

export default function Admin() {
  const { user } = useApp();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('Enquiries');
  const [error, setError] = useState('');
  const load = () => api('/admin/summary').then(setData).catch((e) => setError(e.message));
  useEffect(() => { if (user?.isAdmin) load(); }, [user]);

  if (!user?.isAdmin) return <Navigate to="/dashboard" replace />;
  if (!data) return <div className="container section center">{error ? <div className="alert alert-error">{error}</div> : <span className="spinner" />}</div>;

  async function setStatus(id, status) {
    try { await api(`/admin/enquiries/${id}`, { method: 'POST', body: { status } }); load(); } catch (e) { setError(e.message); }
  }

  const t = data.totals;
  return (
    <section className="section-sm">
      <div className="container">
        <div className="eyebrow">Admin</div>
        <h1 style={{ fontSize: '2rem' }}>Business overview</h1>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="grid grid-4">
          <div className="card"><div className="small muted">Clients</div><div className="stat">{t.clients}</div><div className="small muted">{t.kycProfiles} with completed profile</div></div>
          <div className="card"><div className="small muted">Lumpsum allotted</div><div className="stat">{rupees(t.lumpsumAllotted)}</div></div>
          <div className="card"><div className="small muted">SIP book</div><div className="stat">{rupees(t.sipBookMonthly)}</div><div className="small muted">{t.activeSips} active SIPs / month</div></div>
          <div className="card"><div className="small muted">New enquiries</div><div className="stat">{t.newEnquiries}</div></div>
        </div>

        <div className="seg" style={{ margin: '2rem 0 1rem' }}>
          {TABS.map((x) => <button key={x} className={tab === x ? 'on' : ''} onClick={() => setTab(x)}>{x}</button>)}
        </div>

        <div className="card table-wrap" style={{ padding: 0 }}>
          {tab === 'Enquiries' && (
            <table>
              <thead><tr><th>Date</th><th>Name</th><th>Mobile</th><th>Interested in</th><th>Message</th><th>Status</th></tr></thead>
              <tbody>{data.enquiries.map((e) => (
                <tr key={e.id}>
                  <td>{fmtDate(e.createdAt)}</td><td>{e.name}<div className="small muted">{e.email}</div></td>
                  <td><a href={`tel:+91${e.phone}`}>{e.phone}</a> · <a href={`https://wa.me/91${e.phone}`} target="_blank" rel="noreferrer">WhatsApp</a></td>
                  <td>{e.service}</td><td className="small" style={{ maxWidth: 320, whiteSpace: 'pre-wrap' }}>{e.message}</td>
                  <td>
                    <select value={e.status} onChange={(ev) => setStatus(e.id, ev.target.value)} style={{ padding: '0.3rem 0.5rem' }}>
                      <option>NEW</option><option>CONTACTED</option><option>CLOSED</option>
                    </select>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          )}
          {tab === 'Clients' && (
            <table>
              <thead><tr><th>Joined</th><th>Name</th><th>Contact</th><th>PAN</th><th>Bank</th><th>Profile</th></tr></thead>
              <tbody>{data.clients.map((c) => (
                <tr key={c.id}>
                  <td>{fmtDate(c.createdAt)}</td><td>{c.name}</td><td>{c.email}<div className="small muted">{c.mobile}</div></td>
                  <td>{c.pan || '—'}</td><td>{c.bank || '—'}</td>
                  <td>{c.profileDone ? <span className="pill">Complete</span> : <span className="pill pill-gold">Pending</span>}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
          {tab === 'Orders' && (
            <table>
              <thead><tr><th>Date</th><th>Client</th><th>Fund</th><th className="num">Amount</th><th>Exchange</th><th>Status</th></tr></thead>
              <tbody>{data.orders.map((o) => (
                <tr key={o.id}>
                  <td>{fmtDate(o.createdAt)}</td><td>{o.clientName}</td><td>{o.schemeName}<div className="small muted">{o.exchangeOrderNo}</div></td>
                  <td className="num">{rupees2(o.amount)}</td><td>{o.exchange}</td><td>{o.status}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
          {tab === 'SIPs' && (
            <table>
              <thead><tr><th>Registered</th><th>Client</th><th>Fund</th><th className="num">Amount</th><th>Day</th><th>Exchange</th><th>Status</th></tr></thead>
              <tbody>{data.sips.map((s) => (
                <tr key={s.id}>
                  <td>{fmtDate(s.createdAt)}</td><td>{s.clientName}</td><td>{s.schemeName}</td>
                  <td className="num">{rupees(s.amount)}</td><td>{s.sipDay}</td><td>{s.exchange}</td><td>{s.status}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
          {((tab === 'Enquiries' && !data.enquiries.length) || (tab === 'Clients' && !data.clients.length) || (tab === 'Orders' && !data.orders.length) || (tab === 'SIPs' && !data.sips.length)) && (
            <p className="muted" style={{ padding: '1.25rem' }}>Nothing here yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}
