import PageHead from '../components/PageHead.jsx';
import { SITE } from '../config/site.js';

export default function Grievance() {
  const g = SITE.grievance;
  return (
    <>
      <PageHead eyebrow="Investor protection" title="Investor grievance redressal">We take every complaint seriously. Here is how to reach us and how to escalate.</PageHead>
      <section className="section-sm">
        <div className="container grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card steps grid" style={{ gap: '1.5rem' }}>
            <div className="step">
              <h3>Contact us first</h3>
              <p className="muted" style={{ margin: 0 }}>
                {g.officer}<br />📞 <a href={`tel:${g.phone.replace(/\s/g, '')}`}>{g.phone}</a><br />✉️ <a href={`mailto:${g.email}`}>{g.email}</a><br />
                We acknowledge within 1 working day and aim to resolve within 7 working days.
              </p>
            </div>
            <div className="step">
              <h3>Escalate to the fund house</h3>
              <p className="muted" style={{ margin: 0 }}>Write to the investor service team of the concerned AMC, or raise a request on MF Central (mfcentral.com).</p>
            </div>
            <div className="step">
              <h3>Approach SEBI</h3>
              <p className="muted" style={{ margin: 0 }}>
                If still unresolved, lodge a complaint on SEBI SCORES (<a href="https://scores.sebi.gov.in" target="_blank" rel="noreferrer">scores.sebi.gov.in</a>)
                or use the SMART ODR portal (<a href="https://smartodr.in" target="_blank" rel="noreferrer">smartodr.in</a>) for online dispute resolution.
              </p>
            </div>
          </div>
          <div className="card">
            <h3>Office</h3>
            <p className="muted">{SITE.name}<br />{SITE.address}<br />{SITE.hours}</p>
            <h3>Registration</h3>
            <ul className="muted">{SITE.distributors.map((d) => <li key={d.arn}>{d.name}: {d.arn} (valid {d.validFrom} to {d.validTill})</li>)}</ul>
          </div>
        </div>
      </section>
    </>
  );
}
