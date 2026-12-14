import { Link, useParams } from 'react-router-dom';
import PageHead from '../components/PageHead.jsx';
import EnquiryForm from '../components/EnquiryForm.jsx';
import { SERVICES, serviceBySlug } from '../config/services.js';
import { SITE } from '../config/site.js';

export function ServicesIndex() {
  return (
    <>
      <PageHead eyebrow="What we do" title="Our services">
        From your first SIP to retirement planning: investments and protection for every stage of life, under one roof in {SITE.city}.
      </PageHead>
      <section className="section-sm">
        <div className="container grid grid-3">
          {SERVICES.map((s) => (
            <Link to={`/services/${s.slug}`} key={s.slug} className="card card-link">
              <div className="icon-badge">{s.icon}</div>
              <h3>{s.title}</h3>
              <p className="muted small" style={{ margin: 0 }}>{s.short}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

export function ServiceDetail() {
  const { slug } = useParams();
  const s = serviceBySlug(slug);
  if (!s) return <div className="container section center"><h1>Service not found</h1><Link to="/services">All services</Link></div>;
  return (
    <>
      <PageHead eyebrow="Services" title={s.title}>{s.short}</PageHead>
      <section className="section-sm">
        <div className="container calc">
          <div>
            <p className="lead" style={{ color: 'var(--ink)' }}>{s.intro}</p>
            <div className="card">
              <h3>What you get</h3>
              <ul className="muted">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <div className="kv"><span>Minimum investment</span><strong>{s.minimum}</strong></div>
              <div className="kv"><span>Regulated by</span><strong>{s.regulator}</strong></div>
            </div>
            {s.cta && <Link to={s.cta.to} className="btn btn-primary" style={{ marginTop: '1.25rem' }}>{s.cta.label}</Link>}
            <p className="small muted" style={{ marginTop: '1.5rem' }}>
              Investments are subject to market and other risks. Read all offer documents carefully. Products other than mutual funds
              (insurance, bonds, FDs, NPS, PMS, SIF, AIF) are offered as a distributor or referral partner of the respective provider.
            </p>
            <div className="grid grid-3" style={{ marginTop: '1.5rem' }}>
              {SERVICES.filter((x) => x.slug !== s.slug).slice(0, 3).map((x) => (
                <Link to={`/services/${x.slug}`} key={x.slug} className="card card-link"><strong>{x.icon} {x.title}</strong></Link>
              ))}
            </div>
          </div>
          <EnquiryForm service={s.title} title={`Talk to us about ${s.title}`} />
        </div>
      </section>
    </>
  );
}
