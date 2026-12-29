// Fund search: results appear while typing.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { categoryByKey } from '@shared/amfi.js';
import { useApi } from '../lib/hooks.js';
import { rupees2 } from '../lib/format.js';
import Icon from './Icon.jsx';
import { Dialog, ErrorNote } from './ui.jsx';

const POPULAR = ['SBI Small Cap', 'Parag Parikh Flexi Cap', 'Nifty 50 Index', 'ELSS', 'Liquid'];

export function useLater(value, ms = 220) {
  const [late, setLate] = useState(value);
  useEffect(() => { const t = setTimeout(() => setLate(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return late;
}

export default function Search({ onClose }) {
  const [text, setText] = useState('');
  const words = useLater(text.trim());
  const { data, error, loading } = useApi(words.length > 1 ? `/funds?q=${encodeURIComponent(words)}&size=20` : null);
  return (
    <Dialog title="Search mutual funds" onClose={onClose} width={680}>
      <div className="with-icon"><Icon name="search" size={18} /><input className="input" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a fund name, fund house or type" aria-label="Fund name" autoComplete="off" /></div>
      {words.length < 2 && <div className="row g2 wrap-row">{POPULAR.map((p) => <button type="button" key={p} className="pill" onClick={() => setText(p)}>{p}</button>)}</div>}
      <ErrorNote error={error} />
      <div className="found" aria-live="polite" aria-busy={loading}>
        {words.length > 1 && data && data.total === 0 && <p className="soft">No fund matches “{words}”. Try fewer words, or only the fund house.</p>}
        {data?.funds.map((f) => (
          <Link key={f.code} to={`/mutual-funds/${f.code}`} onClick={onClose}><span><b>{f.name}</b><small>{categoryByKey[f.cat]?.label}</small></span><span className="num">{rupees2(f.nav)}</span></Link>
        ))}
        {data && data.total > data.funds.length && <p className="hint">Showing the closest {data.funds.length} of {data.total}. Type more to narrow it down.</p>}
      </div>
    </Dialog>
  );
}
