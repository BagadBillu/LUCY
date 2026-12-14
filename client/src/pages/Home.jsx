import { useState } from 'react';
import { Link } from 'react-router-dom';
import { sipFutureValue, goalSip } from '../lib/calc.js';
import { rupees, compact } from '../lib/format.js';
import { SITE, AMC_PARTNERS } from '../config/site.js';
import { SERVICES } from '../config/services.js';
import EnquiryForm from '../components/EnquiryForm.jsx';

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

const GOALS = [
  ['🎓', 'Child education', 2500000, 12],
  ['🏠', 'Dream home', 5000000, 10],
  ['🧓', 'Retirement', 30000000, 25],
  ['🚗', 'New car', 1000000, 5],
  ['💍', 'Wedding', 2000000, 8],
  ['✈️', 'World tour', 800000, 4],
];

function GoalPlanner() {
  const [g, setG] = useState(0);
  const [amount, setAmount] = useState(GOALS[0][2]);
  const [years, setYears] = useState(GOALS[0][3]);
  const [ask, setAsk] = useState(false);
  const res = goalSip(amount, years, 12, 6);
  const pick = (i) => { setG(i); setAmount(GOALS[i][2]); setYears(GOALS[i][3]); setAsk(false); };
  return (
    <div className="calc">
      <div className="card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
          {GOALS.map(([icon, name], i) => (
            <button key={name} className={`btn btn-sm ${g === i ? 'btn-primary' : 'btn-outline'}`} onClick={() => pick(i)}>{icon} {name}</button>
          ))}
        </div>
        <div className="slider-row">
          <div className="top"><span>Cost today</span><span>{compact(amount)}</span></div>
          <input type="range" min="100000" max="50000000" step="100000" value={amount} onChange={(e) => setAmount(+e.target.value)} />
        </div>
        <div className="slider-row">
          <div className="top"><span>Years to goal</span><span>{years} yrs</span></div>
          <input type="range" min="1" max="35" value={years} onChange={(e) => setYears(+e.target.value)} />
        </div>
        <p className="small muted" style={{ margin: 0 }}>Assumes 6% inflation and 12% p.a. return, for illustration.</p>
      </div>
      {ask ? (
        <EnquiryForm service={`Goal: ${GOALS[g][1]}`} title="Get your goal plan" defaultMessage={`Goal: ${GOALS[g][1]}, ${compact(amount)} in today's money, in ${years} years. Suggested SIP about ${rupees(res.monthly)}/month.`} />
      ) : (
        <div className="card">
          <div className="small muted">{GOALS[g][0]} {GOALS[g][1]} will cost about</div>
          <div className="result-big">{compact(res.target)}</div>
          <div className="kv"><span>Monthly SIP needed</span><strong style={{ color: 'var(--green-700)', fontSize: '1.2rem' }}>{rupees(res.monthly)}</strong></div>
          <div className="kv"><span>Total you will invest</span><strong>{compact(res.invested)}</strong></div>
          <div style={{ display: 'grid', gap: '0.5rem', marginTop: '1rem' }}>
            <Link to="/invest?type=SIP" className="btn btn-primary">Start this SIP</Link>
            <button className="btn btn-outline" onClick={() => setAsk(true)}>Get a detailed plan from us</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Compare() {
  const monthly = 10000;
  const years = 10;
  const options = [['Savings account', 3], ['Fixed deposit', 6.5], ['Gold', 9], ['Equity mutual fund', 12]];
  const rows = options.map(([k, r]) => [k, r, sipFutureValue(monthly, r, years).value]);
  const max = Math.max(...rows.map((r) => r[2]));
  return (
    <div className="card">
      <h3>₹10,000 a month for 10 years</h3>
      <p className="small muted">Total invested ₹12 lakh. Values at assumed average annual returns.</p>
      {rows.map(([k, r, v]) => (
        <div key={k} style={{ marginBottom: '0.9rem' }}>
          <div className="kv" style={{ border: 0, padding: '0 0 0.3rem' }}><span>{k} <span className="muted small">@{r}%</span></span><strong>{compact(v)}</strong></div>
          <div style={{ height: 12, background: 'var(--green-100)', borderRadius: 99 }}>
            <div style={{ width: `${(v / max) * 100}%`, height: '100%', borderRadius: 99, background: k.includes('mutual') ? 'var(--green-700)' : '#9cc9b4' }} />
          </div>
        </div>
      ))}
      <p className="small muted" style={{ margin: 0 }}>
        Illustrative assumed rates, not actual or guaranteed returns. Mutual funds carry market risk and their returns vary; savings and FDs offer
        capital stability. Taxes are not considered.
      </p>
    </div>
  );
}

const WHY = [
  ['🤝', `Since ${SITE.since}`, 'Two decades of helping families in and around Khandwa invest with discipline.'],
  ['🔁', 'BSE & NSE, your choice', 'Every order can be routed through BSE StAR MF or NSE NMF II.'],
  ['📱', 'Invest on your own, anytime', 'Start SIPs, invest lumpsum and track your portfolio online, without waiting for anyone.'],
  ['🔍', 'Every charge on the table', 'Stamp duty, exit load and our commission shown before you confirm.'],
  ['🛡️', 'Your money never touches us', 'Payments go from your bank to the exchange clearing corporation.'],
  ['🧑‍💼', 'Real people to call', 'Help with KYC, nominations, statements, claims and transmissions.'],
];

const FAQ = [
  ['What is a SIP?', 'A Systematic Investment Plan lets you invest a fixed amount in a mutual fund every month. It builds discipline and averages your purchase cost across market ups and downs.'],
  ['How much do I need to start?', 'Many funds accept SIPs from ₹100–₹500 a month. Each scheme sets its own minimum, which is checked when you place the order.'],
  [`Is my money safe with ${SITE.name}?`, 'Your payment goes directly from your bank account to the exchange clearing corporation, and units are allotted in your own name by the fund house. We never hold your money or units.'],
  ['What does it cost me?', 'There is no platform or transaction fee. Government stamp duty of 0.005% applies on purchases. We earn a trail commission from the fund house, which is already part of the expense ratio. See the Charges page for details.'],
  ['Can I stop or change my SIP?', 'Yes. You can cancel a SIP anytime from My Portfolio. Units already bought stay invested until you redeem them.'],
  ['What do I need to open an account?', 'Your PAN, a KYC-compliant status (we help if you are not), a bank account in your name and, optionally, nominee details.'],
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <div>
            <div className="eyebrow" style={{ color: 'var(--gold)' }}>AMFI-registered Mutual Fund Distributor · {SITE.city}</div>
            <h1>Simplifying investing. <em>Growing wealth since {SITE.since}.</em></h1>
            <p className="lead">
              Invest in mutual funds on your own (SIP or lumpsum, through BSE or NSE) with every charge shown upfront, and a team you can
              always call.
            </p>
            <div className="hero-actions">
              <Link to="/invest" className="btn btn-gold">Start investing</Link>
              <Link to="/mutual-funds" className="btn btn-outline">Explore funds</Link>
            </div>
            <div className="trust">
              <span>BSE StAR MF & NSE NMF II</span>
              <span>Zero platform fee</span>
              <span>Paperless onboarding</span>
            </div>
          </div>
          <MiniSip />
        </div>
      </section>

      <section style={{ background: '#fff', borderBottom: '1px solid var(--line)' }}>
        <div className="container grid grid-4" style={{ padding: '2rem 0' }}>
          {SITE.stats.map((s) => (
            <div key={s.label} className="center"><div className="stat">{s.value}</div><div className="small muted">{s.label}</div></div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="center" style={{ marginBottom: '2.5rem' }}>
            <div className="eyebrow">Our services</div>
            <h2>Everything for your financial journey</h2>
          </div>
          <div className="grid grid-3">
            {SERVICES.slice(0, 6).map((s) => (
              <Link to={`/services/${s.slug}`} className="card card-link" key={s.slug}>
                <div className="icon-badge">{s.icon}</div>
                <h3>{s.title}</h3>
                <p className="muted small" style={{ margin: 0 }}>{s.short}</p>
              </Link>
            ))}
          </div>
          <div className="center" style={{ marginTop: '1.5rem' }}><Link to="/services" className="btn btn-outline">All services</Link></div>
        </div>
      </section>

      <section className="section" style={{ background: '#fff', borderBlock: '1px solid var(--line)' }}>
        <div className="container">
          <div className="center" style={{ marginBottom: '2rem' }}>
            <div className="eyebrow">Goal planner</div>
            <h2>What are you investing for?</h2>
            <p className="lead">Pick a goal and see the monthly SIP that could get you there.</p>
          </div>
          <GoalPlanner />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="center" style={{ marginBottom: '2.5rem' }}>
            <div className="eyebrow">Why {SITE.name}</div>
            <h2>Why families invest with us</h2>
          </div>
          <div className="grid grid-3">
            {WHY.map(([icon, t, d]) => (
              <div className="card" key={t}>
                <div className="icon-badge">{icon}</div>
                <h3>{t}</h3>
                <p className="muted small" style={{ margin: 0 }}>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: '#fff', borderBlock: '1px solid var(--line)' }}>
        <div className="container grid grid-2" style={{ alignItems: 'center', gap: '3rem' }}>
          <div>
            <div className="eyebrow">The power of compounding</div>
            <h2>Where should your monthly savings go?</h2>
            <p className="lead">Over long periods, the difference between asset classes adds up. Here&apos;s an illustration.</p>
            <Link to="/calculators" className="btn btn-primary">Try all calculators</Link>
          </div>
          <Compare />
        </div>
      </section>

      <section className="section">
        <div className="container grid grid-2" style={{ alignItems: 'center', gap: '3rem' }}>
          <div className="steps grid" style={{ gap: '1.5rem' }}>
            <div className="step"><h3>Create your account</h3><p className="muted">Email and mobile number. Takes a minute.</p></div>
            <div className="step"><h3>Complete your profile</h3><p className="muted">PAN, bank details and nominee. You must be KYC-compliant (we can help if you aren&apos;t).</p></div>
            <div className="step"><h3>Pick a fund & amount</h3><p className="muted">Choose SIP or lumpsum and the exchange: BSE or NSE.</p></div>
            <div className="step"><h3>Pay & you&apos;re invested</h3><p className="muted">Pay via UPI / net banking, or set up auto-debit for SIPs.</p></div>
          </div>
          <div>
            <div className="eyebrow">Our approach</div>
            <h2>From sign-up to your first SIP in four steps</h2>
            <p className="lead">The whole flow is self-service, and we&apos;re a call away whenever you want help.</p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link to="/signup" className="btn btn-primary">Start your journey</Link>
              <Link to="/tools/top-funds" className="btn btn-outline">See top funds</Link>
            </div>
          </div>
        </div>
      </section>

      {SITE.testimonials.length > 0 && (
        <section className="section-sm">
          <div className="container">
            <div className="center" style={{ marginBottom: '2rem' }}><div className="eyebrow">Testimonials</div><h2>What our clients say</h2></div>
            <div className="grid grid-3">
              {SITE.testimonials.map((t) => (
                <div className="card" key={t.name}><p>“{t.text}”</p><strong>{t.name}</strong><div className="small muted">{t.city}</div></div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section-sm" style={{ background: '#fff', borderBlock: '1px solid var(--line)' }}>
        <div className="container center">
          <div className="eyebrow">Our AMC partners</div>
          <p className="muted" style={{ maxWidth: 900, margin: '0 auto' }}>{AMC_PARTNERS.join(' · ')}</p>
        </div>
      </section>

      <section className="section">
        <div className="container grid grid-2" style={{ alignItems: 'start', gap: '3rem' }}>
          <div>
            <div className="eyebrow">FAQ</div>
            <h2>Frequently asked questions</h2>
            {FAQ.map(([q, a]) => (
              <details key={q} className="card" style={{ marginBottom: '0.75rem', padding: '1rem 1.25rem' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 600 }}>{q}</summary>
                <p className="muted" style={{ margin: '0.75rem 0 0' }}>{a}</p>
              </details>
            ))}
          </div>
          <div>
            <div className="eyebrow">Get in touch</div>
            <h2>Have a question? We&apos;ll call you.</h2>
            <EnquiryForm service="Home page enquiry" />
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div className="band">
            <div>
              <h2>Your money plant starts with one SIP.</h2>
              <p style={{ color: '#c9dfd3', margin: '0.5rem 0 0' }}>Start in minutes. Pause or stop anytime.</p>
            </div>
            <Link to="/invest" className="btn btn-gold">Start investing</Link>
          </div>
        </div>
      </section>
    </>
  );
}
