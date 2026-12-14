import { Link } from 'react-router-dom';
import PageHead from '../components/PageHead.jsx';
import EnquiryForm from '../components/EnquiryForm.jsx';
import { SITE } from '../config/site.js';

const tel = (p) => `tel:${p.replace(/\s/g, '')}`;

export default function Contact() {
  return (
    <>
      <PageHead eyebrow="Contact" title="We're here to help">Questions about KYC, a fund, insurance or your portfolio? Reach out.</PageHead>
      <section className="section-sm">
        <div className="container grid grid-2" style={{ alignItems: 'start' }}>
          <EnquiryForm service="Contact page" title="Send us a message" />
          <div className="grid" style={{ gap: '1rem' }}>
            <div className="card">
              <h3>Call or WhatsApp</h3>
              <p className="muted" style={{ margin: 0 }}>
                <a href={tel(SITE.phone)}>{SITE.phone}</a>{SITE.phone2 && <> · <a href={tel(SITE.phone2)}>{SITE.phone2}</a></>}<br />{SITE.hours}
              </p>
              <a className="btn btn-primary btn-sm" style={{ marginTop: '0.75rem' }} href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noreferrer">Chat on WhatsApp</a>
            </div>
            <div className="card"><h3>Email</h3><p style={{ margin: 0 }}><a href={`mailto:${SITE.email}`}>{SITE.email}</a></p></div>
            <div className="card">
              <h3>Office</h3>
              <p className="muted" style={{ margin: 0 }}>{SITE.address}</p>
              {SITE.mapsUrl && <a href={SITE.mapsUrl} target="_blank" rel="noreferrer" className="small">Open in Google Maps ↗</a>}
            </div>
            <div className="card"><h3>Grievances</h3><p className="muted small" style={{ margin: 0 }}>See our <Link to="/grievance">grievance redressal process</Link>.</p></div>
          </div>
        </div>
      </section>
    </>
  );
}
