import { useState } from 'react';
import PageHead from '../components/PageHead.jsx';
import { SITE } from '../config/site.js';

export default function Contact() {
  const [f, setF] = useState({ name: '', phone: '', message: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const body = encodeURIComponent(`Name: ${f.name}\nPhone: ${f.phone}\n\n${f.message}`);
  return (
    <>
      <PageHead eyebrow="Contact" title="We're here to help">Questions about KYC, a fund, or your portfolio? Reach out.</PageHead>
      <section className="section-sm">
        <div className="container grid grid-2" style={{ alignItems: 'start' }}>
          <form className="card" onSubmit={(e) => { e.preventDefault(); window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent('Enquiry from website')}&body=${body}`; }}>
            <h3>Send us a message</h3>
            <div className="field"><label>Name</label><input value={f.name} onChange={set('name')} required /></div>
            <div className="field"><label>Phone</label><input value={f.phone} onChange={set('phone')} inputMode="tel" required /></div>
            <div className="field"><label>Message</label><textarea rows="5" value={f.message} onChange={set('message')} required /></div>
            <button className="btn btn-primary">Send</button>
          </form>
          <div className="grid" style={{ gap: '1rem' }}>
            <div className="card"><h3>Call or WhatsApp</h3><p className="muted" style={{ margin: 0 }}>{SITE.phone}<br />{SITE.hours}</p></div>
            <div className="card"><h3>Email</h3><p style={{ margin: 0 }}><a href={`mailto:${SITE.email}`}>{SITE.email}</a></p></div>
            <div className="card"><h3>Office</h3><p className="muted" style={{ margin: 0 }}>{SITE.address}</p></div>
            <div className="card"><h3>Grievances</h3><p className="muted small" style={{ margin: 0 }}>{SITE.grievance.officer} · <a href={`mailto:${SITE.grievance.email}`}>{SITE.grievance.email}</a></p></div>
          </div>
        </div>
      </section>
    </>
  );
}
