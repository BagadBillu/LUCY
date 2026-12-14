import { Link } from 'react-router-dom';
import PageHead from '../components/PageHead.jsx';

export const TOOLS = [
  ['/calculators', '🧮', 'Calculators', 'SIP, step-up, lumpsum, goal, crorepati, SWP, STP and EMI calculators.'],
  ['/tools/top-funds', '🏆', 'Top funds', 'Funds in each category ranked by their 1, 3 and 5-year returns.'],
  ['/tools/risk-profile', '🎯', 'Risk profile', 'A 2-minute questionnaire to understand how much risk suits you.'],
  ['/tools/financial-health', '❤️', 'Financial health check', 'Check your emergency fund, insurance, debt and savings rate.'],
  ['/mutual-funds', '🔍', 'Fund explorer', 'Search any scheme, see NAV history and performance.'],
  ['/tools/useful-links', '🔗', 'Useful links', 'KYC, statements, AMFI, SEBI and other official resources.'],
];

export default function Tools() {
  return (
    <>
      <PageHead eyebrow="Tools" title="Free financial tools">Plan, compare and check your finances before you invest.</PageHead>
      <section className="section-sm">
        <div className="container grid grid-3">
          {TOOLS.map(([to, icon, t, d]) => (
            <Link to={to} key={to} className="card card-link">
              <div className="icon-badge">{icon}</div>
              <h3>{t}</h3>
              <p className="muted small" style={{ margin: 0 }}>{d}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
