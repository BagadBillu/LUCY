import { Link } from 'react-router-dom';
import PageHead from '../components/PageHead.jsx';
import { SITE } from '../config/site.js';

export default function About() {
  return (
    <>
      <PageHead eyebrow="About us" title={`The people behind ${SITE.name}`}>
        A family-run practice in {SITE.city}, helping families invest with discipline and clarity since {SITE.since}.
      </PageHead>
      <section className="section-sm">
        <div className="container grid grid-2" style={{ alignItems: 'start' }}>
          <div>
            {/* TODO: replace with your own story */}
            <h2>Our story</h2>
            <p>
              Since {SITE.since}, {SITE.name} has helped families in {SITE.city} and beyond make investing simple. We believe that wealth, like a money plant, grows quietly with
              regular care — a SIP every month, patience through market ups and downs, and honest guidance on costs.
            </p>
            <p>
              We built this platform so you can invest on your own whenever you want, while still having real people to call when you need help.
            </p>
            <h2>What we stand for</h2>
            <ul className="muted">
              <li><strong>Transparency</strong> — every charge and our commission disclosed upfront.</li>
              <li><strong>Discipline</strong> — long-term SIPs over short-term tips.</li>
              <li><strong>Service</strong> — help with KYC, nominations, transmissions and statements.</li>
            </ul>
          </div>
          <div className="grid" style={{ gap: '1rem' }}>
            {SITE.distributors.map((d) => (
              <div className="card" key={d.arn}>
                <div className="icon-badge">🌱</div>
                <h3>{d.name}</h3>
                <p className="muted small" style={{ margin: 0 }}>AMFI-registered Mutual Fund Distributor · {d.arn}</p>
              </div>
            ))}
            <Link to="/contact" className="btn btn-primary">Talk to us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
