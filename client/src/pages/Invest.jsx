import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useApp } from '../components/AppContext.jsx';
import ProfileForm from '../components/ProfileForm.jsx';
import PageHead from '../components/PageHead.jsx';
import { rupees, rupees2 } from '../lib/format.js';
import { commissionFor, RISK_LINE, SITE } from '../config/site.js';

function FundPicker({ onPick }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState([]);
  useEffect(() => {
    if (q.trim().length < 3) return setList([]);
    const t = setTimeout(() => {
      api(`/funds/search?q=${encodeURIComponent(q.trim())}`)
        .then((l) => setList(l.filter((f) => /regular/i.test(f.schemeName) && /growth/i.test(f.schemeName)).slice(0, 12)))
        .catch(() => setList([]));
    }, 300);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <div className="field">
      <label>Search a fund</label>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type at least 3 letters, e.g. Parag Parikh Flexi" />
      {list.length > 0 && (
        <div className="card" style={{ padding: 0, maxHeight: 300, overflow: 'auto' }}>
          {list.map((f) => (
            <button type="button" key={f.schemeCode} className="fund-row" style={{ width: '100%', border: 0, background: 'none', textAlign: 'left', cursor: 'pointer', font: 'inherit' }} onClick={() => onPick(String(f.schemeCode))}>
              {f.schemeName}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Invest() {
  const { meta } = useApp();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const schemeCode = params.get('scheme');
  const [type, setType] = useState(params.get('type') === 'LUMPSUM' ? 'LUMPSUM' : 'SIP');
  const [investor, setInvestor] = useState(undefined);
  const [mandates, setMandates] = useState([]);
  const [editing, setEditing] = useState(false);
  const [fund, setFund] = useState(null);
  const [amount, setAmount] = useState(5000);
  const [sipDay, setSipDay] = useState(5);
  const [exchange, setExchange] = useState('BSE');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);

  const loadInvestor = () => api('/investor').then((d) => { setInvestor(d.investor); setMandates(d.mandates); });

  useEffect(() => { loadInvestor().catch((e) => setError(e.message)); }, []);
  useEffect(() => {
    const t = params.get('type');
    if (t === 'SIP' || t === 'LUMPSUM') setType(t);
  }, [params]);
  useEffect(() => { if (meta?.defaultExchange) setExchange(meta.defaultExchange); }, [meta]);
  useEffect(() => {
    setFund(null);
    if (schemeCode) api(`/funds/${schemeCode}`).then(setFund).catch((e) => setError(e.message));
  }, [schemeCode]);

  if (investor === undefined) return <div className="container section center"><span className="spinner" /></div>;

  if (!investor || editing) {
    return (
      <>
        <PageHead eyebrow="Step 1 of 2" title="Complete your investor profile">One-time setup. After this, every investment takes under a minute.</PageHead>
        <section className="section-sm"><div className="container">
          <ProfileForm initial={investor} onSaved={(inv) => { setInvestor(inv); setEditing(false); }} />
        </div></section>
      </>
    );
  }

  const stampRate = meta?.stampDutyRate ?? 0.00005;
  const net = amount / (1 + stampRate);
  const stamp = amount - net;
  const comm = commissionFor(fund?.meta?.scheme_category);
  const mandate = mandates.find((m) => m.exchange === exchange && m.status === 'APPROVED' && m.maxAmount >= amount);
  const latestNav = fund?.data?.[0] ? Number(fund.data[0].nav) : null;

  async function setupMandate() {
    setBusy(true); setError('');
    try {
      const { mandate: m } = await api('/investor/mandate', { method: 'POST', body: { exchange, maxAmount: Math.max(amount, 25000) } });
      if (m.authUrl) window.location.href = m.authUrl; // live: client approves e-mandate at their bank
      await loadInvestor();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  async function place() {
    setBusy(true); setError('');
    try {
      const body = { type, schemeCode, schemeName: fund.meta.scheme_name, amount, exchange, sipDay, consent };
      const r = await api('/orders', { method: 'POST', body });
      if (r.order?.paymentUrl) {
        if (/^https?:/.test(r.order.paymentUrl)) window.location.href = r.order.paymentUrl;
        else nav(r.order.paymentUrl);
      } else setDone(r.sip);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  if (done) {
    return (
      <section className="section"><div className="container" style={{ maxWidth: 640 }}>
        <div className="card center">
          <div className="icon-badge" style={{ margin: '0 auto 1rem' }}>✓</div>
          <h2>Your SIP is registered</h2>
          <p className="muted">{rupees(done.amount)} every month on day {done.sipDay}, starting {done.startDate}, in {done.schemeName}.</p>
          <p className="small muted">Exchange: {done.exchange} · Registration no. {done.exchangeSipRegNo}</p>
          <Link to="/dashboard" className="btn btn-primary">Go to my portfolio</Link>
        </div>
      </div></section>
    );
  }

  return (
    <>
      <PageHead eyebrow="Invest" title={type === 'SIP' ? 'Start a SIP' : 'Invest lumpsum'} />
      <section className="section-sm">
        <div className="container calc">
          <div className="card">
            <div className="seg" style={{ marginBottom: '1.25rem' }}>
              <button className={type === 'SIP' ? 'on' : ''} onClick={() => setType('SIP')}>Monthly SIP</button>
              <button className={type === 'LUMPSUM' ? 'on' : ''} onClick={() => setType('LUMPSUM')}>Lumpsum</button>
            </div>

            {fund ? (
              <div className="field">
                <label>Fund</label>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
                  <strong>{fund.meta.scheme_name}</strong>
                  <button className="btn btn-ghost btn-sm" onClick={() => setParams({ type })}>Change</button>
                </div>
                <span className="hint">{fund.meta.scheme_category} · latest NAV {rupees2(latestNav)}</span>
              </div>
            ) : schemeCode ? <span className="spinner" /> : (
              <FundPicker onPick={(code) => setParams({ scheme: code, type })} />
            )}

            <div className="field">
              <label>{type === 'SIP' ? 'Monthly amount (₹)' : 'Amount (₹)'}</label>
              <input type="number" min={type === 'SIP' ? meta?.minSip ?? 100 : meta?.minLumpsum ?? 100} step="1" value={amount} onChange={(e) => setAmount(Math.round(Number(e.target.value)))} />
              <span className="hint">Each fund sets its own minimum (often ₹100–₹5,000). The exchange will reject amounts below it.</span>
            </div>

            {type === 'SIP' && (
              <div className="field">
                <label>SIP date (every month)</label>
                <select value={sipDay} onChange={(e) => setSipDay(Number(e.target.value))}>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            )}

            <div className="field">
              <label>Route via exchange</label>
              <div className="seg">
                {(meta?.exchanges || ['BSE', 'NSE']).map((x) => (
                  <button key={x} className={exchange === x ? 'on' : ''} onClick={() => setExchange(x)}>{x === 'BSE' ? 'BSE StAR MF' : 'NSE NMF II'}</button>
                ))}
              </div>
              <span className="hint">Both give the same units at the same NAV. Pick either.</span>
            </div>

            <div className="small muted" style={{ marginTop: '1rem' }}>
              Investing as <strong>{investor.fullName}</strong> · PAN {investor.pan} · Bank {investor.ifsc} {investor.bankAccountMasked}{' '}
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>Edit profile</button>
            </div>
          </div>

          <div className="card">
            <h3>Review & confirm</h3>
            <div className="kv"><span>Amount{type === 'SIP' ? ' / month' : ''}</span><strong>{rupees2(amount)}</strong></div>
            <div className="kv"><span>Stamp duty (0.005%, Govt.)</span><strong>− {rupees2(stamp)}</strong></div>
            <div className="kv"><span>Invested in fund</span><strong>{rupees2(net)}</strong></div>
            {latestNav && <div className="kv"><span>Approx. units at latest NAV</span><strong>{(net / latestNav).toFixed(3)}</strong></div>}
            <div className="kv"><span>Platform / transaction fee</span><strong style={{ color: 'var(--green-700)' }}>₹0</strong></div>

            <div className="alert alert-info small" style={{ marginTop: '1rem' }}>
              <strong>What we earn:</strong> {SITE.name} receives a trail commission from the fund house of about <strong>{comm.range} per year</strong>{' '}
              ({comm.label.toLowerCase()}) on the value of this investment. It is already part of the fund&apos;s expense ratio — you are not charged anything extra.
              Exit load, if any, applies only on redemption as per the scheme. <Link to="/charges">Details</Link>
            </div>

            {type === 'SIP' && !mandate && (
              <div className="alert alert-error small">
                SIPs need an auto-debit mandate on {exchange} (one-time, via net banking / UPI AutoPay).{' '}
                <button className="btn btn-primary btn-sm" style={{ marginTop: '0.5rem' }} disabled={busy} onClick={setupMandate}>
                  Set up mandate up to {rupees(Math.max(amount, 25000))}/month
                </button>
              </div>
            )}

            <label className="check" style={{ marginTop: '0.5rem' }}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span className="small">
                I have read the scheme documents and am investing on my own decision without advice from {SITE.name}. I understand this is a
                Regular Plan and the distributor receives commission as disclosed. {RISK_LINE}
              </span>
            </label>
            {error && <div className="alert alert-error">{error}</div>}
            <button className="btn btn-primary btn-block" disabled={busy || !fund || !consent || (type === 'SIP' && !mandate)} onClick={place}>
              {busy ? 'Please wait…' : type === 'SIP' ? 'Register SIP' : 'Proceed to pay'}
            </button>
            <p className="small muted" style={{ marginTop: '0.75rem' }}>
              Payment goes directly from your bank to the {exchange} clearing corporation. {SITE.name} never receives your money.
              Distributor: {meta?.arn?.primary}{meta?.arn?.euin ? ` · EUIN ${meta.arn.euin}` : ''}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
