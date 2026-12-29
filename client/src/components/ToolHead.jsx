// Heading of every calculator and performance page, with the report button and the list of other tools.
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CALCULATORS } from '@shared/content/calculators.js';
import { useApp } from '../lib/hooks.js';
import Icon from './Icon.jsx';
import { ErrorNote } from './ui.jsx';

export function OtherTools({ tool }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const id = useId();
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  const keys = (e) => {
    if (e.key === 'Escape' && open) { setOpen(false); box.current.querySelector('button').focus(); return; }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    if (!open) { setOpen(true); return; }
    const links = [...box.current.querySelectorAll('a')];
    links[(links.indexOf(document.activeElement) + step + links.length) % links.length]?.focus();
  };
  return (
    <div className="pick" ref={box} onKeyDown={keys} onBlur={(e) => { if (e.relatedTarget && !box.current.contains(e.relatedTarget)) setOpen(false); }}>
      <p id={id}>Explore other calculators</p>
      <button type="button" aria-expanded={open} aria-describedby={id} onClick={() => setOpen(!open)}>{tool.name}<Icon name="up-down" size={14} /></button>
      {open && <ul>{CALCULATORS.filter((c) => c.group === tool.group).map((c) => <li key={c.key}><Link to={c.path} aria-current={c.key === tool.key ? 'page' : undefined} onClick={() => setOpen(false)}>{c.name}</Link></li>)}</ul>}
    </div>
  );
}

// Makes the PDF only when it is asked for, so the page stays light.
export function useReport() {
  const { site } = useApp();
  const [state, setState] = useState({});
  const save = async (report) => {
    setState({ busy: true });
    try { const { saveReport } = await import('../lib/report.js'); await saveReport(site, report()); setState({}); } catch (e) { console.error(e); setState({ error: { message: 'The report could not be made. Please try again.' } }); }
  };
  return { save, ...state };
}

export default function ToolHead({ tool, report }) {
  const pdf = useReport();
  return (
    <>
      <div className="tool-head">
        <div>
          <h2>{tool.title}</h2>
          {(tool.subtitle || report) && (
            <div className="tool-sub">
              {tool.subtitle && <p>{tool.subtitle}</p>}
              {report && <button type="button" className="tool-dl" disabled={pdf.busy} onClick={() => pdf.save(report)}><Icon name="file-pdf" size={14} />{pdf.busy ? 'Please wait…' : 'Download Report'}</button>}
            </div>
          )}
        </div>
        <OtherTools tool={tool} />
      </div>
      <ErrorNote error={pdf.error} />
    </>
  );
}
