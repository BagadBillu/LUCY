import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import { SITE, RISK_LINE } from '../config/site.js';
import { SERVICES } from '../config/services.js';

export default function Footer() {
  return (
    <>
      <footer className="footer">
        <div className="risk-strip">{RISK_LINE}</div>
        <div className="container cols">
          <div>
            <div className="brand" style={{ color: '#fff', marginBottom: '0.8rem' }}><Logo /> {SITE.name}</div>
            <p>{SITE.tagline}</p>
            <p className="small">{SITE.address}<br />{SITE.hours}</p>
            <p className="small">
              <a href={`tel:${SITE.phone.replace(/\s/g, '')}`}>{SITE.phone}</a>{SITE.phone2 && <> · <a href={`tel:${SITE.phone2.replace(/\s/g, '')}`}>{SITE.phone2}</a></>}
              <br /><a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            </p>
          </div>
          <div>
            <h4>Services</h4>
            <ul>
              {SERVICES.map((s) => <li key={s.slug}><Link to={`/services/${s.slug}`}>{s.title}</Link></li>)}
            </ul>
          </div>
          <div>
            <h4>Company</h4>
            <ul>
              <li><Link to="/about">About us</Link></li>
              <li><Link to="/charges">Charges & commissions</Link></li>
              <li><Link to="/disclosures">Disclosures</Link></li>
              <li><Link to="/grievance">Investor grievance redressal</Link></li>
              <li><Link to="/contact">Contact us</Link></li>
            </ul>
            <h4 style={{ marginTop: '1.5rem' }}>Tools</h4>
            <ul>
              <li><Link to="/calculators">Calculators</Link></li>
              <li><Link to="/tools/top-funds">Top funds</Link></li>
              <li><Link to="/tools/risk-profile">Risk profile</Link></li>
              <li><Link to="/tools/useful-links">Useful links</Link></li>
            </ul>
          </div>
          <div>
            <h4>Registration</h4>
            <ul>
              {SITE.distributors.map((d) => (
                <li key={d.arn}>{d.name}<br /><span className="small">{d.arn} ({d.validFrom} to {d.validTill})</span></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="container legal">
          <p>
            {SITE.name} is an AMFI-registered Mutual Fund Distributor. We distribute Regular Plans of mutual fund schemes
            and receive commission from Asset Management Companies, which is included in the scheme&apos;s expense ratio. We
            do not provide investment advice; any information on this site is for general education only. Transactions are
            routed through BSE StAR MF / NSE NMF II, and payments go directly from your bank account to the exchange&apos;s
            clearing corporation — never to {SITE.name}.
          </p>
          <p>
            Past performance may or may not be sustained in future and is not a guarantee of future returns. {RISK_LINE}
          </p>
          <p>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</p>
        </div>
      </footer>
      {SITE.whatsapp && (
        <a className="wa-float" href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">✆</a>
      )}
    </>
  );
}
