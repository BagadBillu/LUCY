// Sandbox payment page. In live mode, clients are sent to the exchange's payment gateway instead.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { rupees2 } from '../lib/format.js';

export default function Pay() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { api(`/orders/${id}`).then((d) => setOrder(d.order)).catch((e) => setError(e.message)); }, [id]);

  async function pay(outcome) {
    setBusy(true);
    try {
      const d = await api(`/orders/${id}/mock-pay`, { method: 'POST', body: { outcome } });
      setOrder(d.order);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  if (error) return <div className="container section"><div className="alert alert-error">{error}</div></div>;
  if (!order) return <div className="container section center"><span className="spinner" /></div>;

  return (
    <section className="section"><div className="container" style={{ maxWidth: 560 }}>
      <div className="card">
        <span className="pill pill-gold">Sandbox payment gateway</span>
        <h2 style={{ marginTop: '0.75rem' }}>{rupees2(order.amount)}</h2>
        <p className="muted">{order.schemeName}<br />Order {order.exchangeOrderNo} · {order.exchange}</p>
        {order.status === 'PAYMENT_PENDING' && (
          <>
            <p className="small muted">In live mode this is the exchange&apos;s UPI / net-banking page. Here you can simulate the result.</p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-primary" disabled={busy} onClick={() => pay('success')}>Simulate successful payment</button>
              <button className="btn btn-outline" disabled={busy} onClick={() => pay('fail')}>Simulate failure</button>
            </div>
          </>
        )}
        {order.status === 'ALLOTTED' && (
          <div className="alert alert-ok">
            Payment received and units allotted{order.units ? `: ${order.units} units @ NAV ${rupees2(order.nav)}` : ''}.
          </div>
        )}
        {order.status === 'PAYMENT_FAILED' && <div className="alert alert-error">Payment failed. No money was debited. You can place the order again.</div>}
        {order.status !== 'PAYMENT_PENDING' && <Link to="/dashboard" className="btn btn-primary">Go to my portfolio</Link>}
      </div>
    </div></section>
  );
}
