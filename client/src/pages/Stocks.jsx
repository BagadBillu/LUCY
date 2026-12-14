import PageHead from '../components/PageHead.jsx';
import { Link } from 'react-router-dom';
import { SITE } from '../config/site.js';

export default function Stocks() {
  const b = SITE.brokerPartner;
  const ready = !!(b.name && b.accountOpenUrl);
  return (
    <>
      <PageHead eyebrow="Equity" title="Stocks on NSE & BSE">
        Buy and sell shares, ETFs and IPOs with a demat & trading account opened through {SITE.name}.
      </PageHead>
      <section className="section-sm">
        <div className="container grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3>Open your demat & trading account</h3>
            {ready ? (
              <>
                <p className="muted">
                  Accounts are opened with <strong>{b.name}</strong> (SEBI Reg. No. {b.sebiRegNo}), a SEBI-registered stock broker. {SITE.name} acts as
                  its Authorised Person. You trade on the broker&apos;s app and your shares are held in your own demat account.
                </p>
                <a className="btn btn-primary" href={b.accountOpenUrl} target="_blank" rel="noreferrer">Open account online</a>
              </>
            ) : (
              <>
                <p className="muted">
                  Stock trading through {SITE.name} is launching soon with a SEBI-registered broking partner. Leave your details and we&apos;ll
                  let you know the moment it&apos;s live.
                </p>
                <Link to="/contact" className="btn btn-primary">Notify me</Link>
              </>
            )}
          </div>
          <div className="card">
            <h3>What you&apos;ll be able to do</h3>
            <ul className="muted">
              <li>Buy & sell shares on NSE and BSE</li>
              <li>Invest in ETFs and apply for IPOs</li>
              <li>Hold everything in your own demat account (CDSL/NSDL)</li>
              <li>See the full charge sheet — brokerage, STT, exchange & SEBI fees, stamp duty, GST, DP charges — before you trade</li>
            </ul>
          </div>
        </div>
        <div className="container" style={{ marginTop: '1.5rem' }}>
          <p className="small muted">
            Investments in the securities market are subject to market risks; read all related documents carefully before investing.
            Brokerage will not exceed SEBI-prescribed limits.
          </p>
        </div>
      </section>
    </>
  );
}
