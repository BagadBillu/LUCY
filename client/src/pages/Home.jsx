import { useState } from 'react';
import { Link } from 'react-router-dom';
import { sipFutureValue } from '../lib/calc.js';
import { rupees, compact } from '../lib/format.js';
import { SITE } from '../config/site.js';

function MiniSip() {
  const [amt, setAmt] = useState(5000);
  const [yrs, setYrs] = useState(10);
  const r = sipFutureValue(amt, 12, yrs);
  return (
    <div className="hero-card">
      <div className="eyebrow" style={{ color: 'var(--gold)' }}>Quick SIP estimate</div>
      <div className="slider-row">
        <div className="top"><span>Monthly SIP</span><span>{rupees(amt)}</span></div>
        <input type="range" min="500" max="100000" step="500" value={amt} onChange={(e) => setAmt(+e.target.value)} />
      </div>
      <div className="slider-row">
        <div className="top"><span>Years</span><span>{yrs} yrs</span></div>
        <input type="range" min="1" max="30" value={yrs} onChange={(e) => setYrs(+e.target.value)} />
      </div>
      <div className="kv"><span>You invest</span><strong>{compact(r.invested)}</strong></div>
      <div className="kv"><span>Estimated value @12% p.a.</span><strong style={{ color: 'var(--gold)' }}>{compact(r.value)}</strong></div>
      <p className="small" style={{ color: '#9fbfb0', margin: '0.8rem 0 0' }}>Illustration only. Returns are not guaranteed.</p>
    </div>
  );
}

const FEATURES = [
  ['📈', 'SIP & Lumpsum, self-serve', 'Pick a fund, choose an amount, pay from your bank. Orders go straight to the exchange — no paperwork, no waiting on us.'],
  ['🔁', 'BSE & NSE, your choice', 'Every order can be routed through BSE StAR MF or NSE NMF II, the two official exchange platforms for mutual funds.'],
  ['🔍', 'Every charge on the table', 'We show exactly what you pay (stamp duty, exit load) and what we earn (trail commission) before you confirm.'],
  ['🛡️', 'Your money never touches us', 'Payments go from your bank to the exchange clearing corporation and units land in your own folio.'],
];

const PRODUCTS = [
  ['/mutual-funds?q=Flexi Cap', 'Equity funds', 'Long-term wealth creation through diversified stock portfolios.'],
  ['/mutual-funds?q=ELSS', 'Tax-saver (ELSS)', 'Save tax under Section 80C (old regime) with a 3-year lock-in.'],
  ['/mutual-funds?q=Liquid', 'Liquid & debt funds', 'Park surplus cash or build an emergency fund.'],
  ['/mutual-funds?q=Hybrid', 'Hybrid funds', 'A blend of equity and debt for a smoother ride.'],
  ['/mutual-funds?q=Index', 'Index funds', 'Low-cost funds that track Nifty, Sensex and other indices.'],
  ['/stocks', 'Stocks & demat', 'Buy shares on NSE & BSE through our broking partner.'],
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <div>
            <div className="eyebrow" style={{ color: 'var(--gold)' }}>AMFI-registered Mutual Fund Distributor</div>
            <h1>Plant a SIP today. <em>Watch your wealth grow.</em></h1>
            <p className="lead">
              {SITE.name} lets you invest in mutual funds on your own — SIP or lumpsum, through BSE or NSE — with every
              charge and commission shown upfront.
            </p>
            <div className="hero-actions">
              <Link to="/invest" className="btn btn-gold">Start a SIP</Link>
              <Link to="/mutual-funds" className="btn btn-outline">Explore funds</Link>
            </div>
            <div className="trust">
              <span>BSE StAR MF & NSE NMF II</span>
              <span>Zero extra platform fee</span>
              <span>Paperless KYC-based onboarding</span>
            </div>
          </div>
          <MiniSip />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="center" style={{ marginBottom: '2.5rem' }}>
            <div className="eyebrow">Why {SITE.name}</div>
            <h2>Investing that&apos;s simple, direct and honest</h2>
          </div>
          <div className="grid grid-4">
            {FEATURES.map(([icon, t, d]) => (
              <div className="card" key={t}>
                <div className="icon-badge">{icon}</div>
                <h3>{t}</h3>
                <p className="muted small">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: '#fff', borderBlock: '1px solid var(--line)' }}>
        <div className="container grid grid-2" style={{ alignItems: 'center', gap: '3rem' }}>
          <div>
            <div className="eyebrow">How it works</div>
            <h2>From sign-up to your first SIP in four steps</h2>
            <p className="lead">The whole flow is self-service. We built it so you never have to wait for anyone.</p>
            <Link to="/signup" className="btn btn-primary">Create free account</Link>
          </div>
          <div className="steps grid" style={{ gap: '1.5rem' }}>
            <div className="step"><h3>Create your account</h3><p className="muted">Email and mobile number — takes a minute.</p></div>
            <div className="step"><h3>Complete your profile</h3><p className="muted">PAN, bank details and nominee. You must be KYC-compliant (we can help if you aren&apos;t).</p></div>
            <div className="step"><h3>Pick a fund & amount</h3><p className="muted">Choose SIP or lumpsum and the exchange — BSE or NSE.</p></div>
            <div className="step"><h3>Pay & you&apos;re invested</h3><p className="muted">Pay via UPI / net banking, or set up auto-debit for SIPs. Units are allotted at the applicable NAV.</p></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="center" style={{ marginBottom: '2.5rem' }}>
            <div className="eyebrow">What you can invest in</div>
            <h2>Products for every goal</h2>
          </div>
          <div className="grid grid-3">
            {PRODUCTS.map(([to, t, d]) => (
              <Link to={to} className="card card-link" key={t}>
                <h3>{t}</h3>
                <p className="muted small" style={{ margin: 0 }}>{d}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container grid grid-2">
          <div className="card">
            <div className="eyebrow">Transparency</div>
            <h3>What we earn, in plain words</h3>
            <p className="muted">
              We distribute Regular Plans. The fund house pays us a trail commission out of the scheme&apos;s expense
              ratio — we charge you nothing on top. The exact rate for each fund is disclosed before you invest.
            </p>
            <Link to="/charges">See all charges →</Link>
          </div>
          <div className="card">
            <div className="eyebrow">Plan ahead</div>
            <h3>Calculators for every decision</h3>
            <p className="muted">SIP, step-up SIP, lumpsum, goal planning and SWP calculators to see what your money could become.</p>
            <Link to="/calculators">Open calculators →</Link>
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div className="band">
            <div>
              <h2>Your money plant starts with ₹500.</h2>
              <p style={{ color: '#c9dfd3', margin: '0.5rem 0 0' }}>Start a SIP in minutes. Pause or stop anytime.</p>
            </div>
            <Link to="/invest" className="btn btn-gold">Start investing</Link>
          </div>
        </div>
      </section>
    </>
  );
}
