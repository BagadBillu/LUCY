import { Link, useNavigate } from 'react-router-dom';
import { categoryByKey } from '@shared/amfi.js';
import { pct, rupees2 } from '../lib/format.js';

// The list of funds used on the home page, the category pages and Top Funds.
export default function FundTable({ funds, caption, small, cls = '' }) {
  const go = useNavigate();
  const cell = (n) => <td className="n semi num">{n == null ? <span className="muted" title="The fund is younger than this">–</span> : pct(n)}</td>;
  return (
    <div className={`table-box ${cls}`} role="region" aria-label={caption} tabIndex={0}>
      <table className={`table funds ${small ? 'tight' : ''}`}>
        <caption className="sr">{caption}</caption>
        <thead><tr><th scope="col">Fund Name</th><th scope="col" className="n">Nav</th><th scope="col" className="n">1Y Return</th><th scope="col" className="n">3Y Return</th><th scope="col" className="n">5Y Return</th></tr></thead>
        <tbody>
          {funds.map((f) => {
            const c = categoryByKey[f.cat];
            return (
              <tr key={f.code} className="go" onClick={(e) => { if (!e.target.closest('a')) go(`/mutual-funds/${f.code}`); }}>
                <td className="fund-name"><Link to={`/mutual-funds/${f.code}`}>{f.name} - Regular Plan - Growth</Link><p>{c ? `${c.group}-${c.label}` : ''}</p></td>
                <td className="n num">{rupees2(f.nav)}</td>{cell(f.r1)}{cell(f.r3)}{cell(f.r5)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
