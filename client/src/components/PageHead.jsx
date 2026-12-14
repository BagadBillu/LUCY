export default function PageHead({ eyebrow, title, children }) {
  return (
    <section className="page-head">
      <div className="container">
        {eyebrow && <div className="eyebrow" style={{ color: 'var(--gold)' }}>{eyebrow}</div>}
        <h1>{title}</h1>
        {children && <p className="lead">{children}</p>}
      </div>
    </section>
  );
}
