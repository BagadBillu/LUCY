import { Link } from 'react-router-dom';
import PageHead from '../components/PageHead.jsx';
import { COMMISSION_RANGES, SITE } from '../config/site.js';

const MF_CHARGES = [
  ['Account opening', '₹0', 'Free. No annual maintenance charge.', 'us'],
  ['Platform / transaction fee', '₹0', 'We do not deduct transaction charges from your investment.', 'us'],
  ['Stamp duty', '0.005% of purchase amount', 'Levied by the Government on every purchase, SIP instalment and switch-in. Deducted before units are allotted.', 'govt'],
  ['Expense ratio (TER)', 'As per scheme', 'Charged by the fund house daily within the NAV. You never pay it separately. Regular plans include our commission inside this.', 'amc'],
  ['Exit load', 'As per scheme', 'Only if you redeem before a set period (e.g. 1% within 1 year for many equity funds). It goes back to the scheme, not to us.', 'amc'],
  ['STT on redemption', '0.001% (equity-oriented funds)', 'Securities Transaction Tax on selling units of equity-oriented funds.', 'govt'],
  ['Capital gains tax', 'As per Income Tax Act', 'Payable by you on gains when you redeem. Rates depend on fund type and holding period — check current rules or ask your tax advisor.', 'govt'],
];

const WHO = { us: ['pill', SITE.name], govt: ['pill pill-grey', 'Government'], amc: ['pill pill-gold', 'Fund house'] };

export default function Charges() {
  return (
    <>
      <PageHead eyebrow="No fine print" title="Charges & commissions">
        Every rupee you pay, who receives it, and exactly how {SITE.name} earns money — on one page.
      </PageHead>
      <section className="section-sm">
        <div className="container">
          <h2>Mutual funds</h2>
          <div className="card table-wrap" style={{ padding: 0 }}>
            <table>
              <thead><tr><th>Charge</th><th>Amount</th><th>Paid to</th><th>Details</th></tr></thead>
              <tbody>
                {MF_CHARGES.map(([c, a, d, w]) => (
                  <tr key={c}><td><strong>{c}</strong></td><td>{a}</td><td><span className={WHO[w][0]}>{WHO[w][1]}</span></td><td className="muted">{d}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 style={{ marginTop: '3rem' }}>How we earn: trail commission</h2>
          <div className="grid grid-2" style={{ alignItems: 'start' }}>
            <div>
              <p>
                {SITE.name} is an AMFI-registered Mutual Fund Distributor. We offer <strong>Regular Plans</strong>. For every rupee you keep invested,
                the fund house pays us a small yearly <strong>trail commission</strong>, taken from the scheme&apos;s expense ratio.
              </p>
              <p>
                That is our only income from your mutual fund investments. We take no upfront commission, and we never receive your money.
                Your Consolidated Account Statement (CAS) shows the actual commission paid on your holdings every half-year.
              </p>
              <p className="muted small">Indicative ranges below; the exact rate per scheme is shown at checkout and is available on request.</p>
            </div>
            <div className="card table-wrap" style={{ padding: 0 }}>
              <table>
                <thead><tr><th>Category</th><th className="num">Trail per year</th></tr></thead>
                <tbody>
                  {COMMISSION_RANGES.map((c) => <tr key={c.label}><td>{c.label}</td><td className="num">{c.range}</td></tr>)}
                </tbody>
              </table>
            </div>
          </div>

          <h2 style={{ marginTop: '3rem' }}>Regular plan vs Direct plan</h2>
          <div className="grid grid-2">
            <div className="card">
              <h3>Regular plan (what we offer)</h3>
              <ul className="muted">
                <li>Bought through a distributor like us.</li>
                <li>Expense ratio includes the distributor&apos;s commission, so it is higher than the Direct plan of the same scheme.</li>
                <li>You get our platform, paperwork help, service requests and reminders.</li>
              </ul>
            </div>
            <div className="card">
              <h3>Direct plan</h3>
              <ul className="muted">
                <li>Bought directly from the fund house or an execution-only platform.</li>
                <li>No distributor commission, so a lower expense ratio and slightly higher returns over time.</li>
                <li>You handle everything yourself.</li>
              </ul>
            </div>
          </div>
          <p className="small muted" style={{ marginTop: '1rem' }}>We believe you should know this difference before you choose. Both are legitimate; pick what suits you.</p>

          <h2 style={{ marginTop: '3rem' }}>Stocks</h2>
          <p>
            Stock investing is provided through our SEBI-registered broking partner. Brokerage, exchange transaction charges, SEBI turnover fee,
            STT, stamp duty, GST and demat (DP) charges are set by the broker and the regulators — see the <Link to="/stocks">Stocks page</Link> for
            the partner&apos;s current tariff.
          </p>
        </div>
      </section>
    </>
  );
}
