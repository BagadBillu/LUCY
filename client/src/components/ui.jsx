// Small building blocks used on every page.
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';

const outside = (to) => /^(https?:|mailto:|tel:)/.test(to || '');

export function Btn({ to, arrow = true, busy, className = '', children, disabled, ...rest }) {
  const inner = <><span>{busy ? 'Please wait…' : children}</span>{arrow && <span className="dot"><Icon name="go" size={20} /></span>}</>;
  const cls = `btn ${arrow ? '' : 'plain'} ${className}`;
  if (to && outside(to)) return <a className={cls} href={to} {...(/^http/.test(to) ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>{inner}</a>;
  if (to) return <Link className={cls} to={to} {...rest}>{inner}</Link>;
  return <button type="button" className={cls} disabled={disabled || busy} {...rest}>{inner}</button>;
}

// A link that opens other websites in a new tab and says so to screen readers.
export function Out({ to, children, ...rest }) {
  return <a href={to} target="_blank" rel="noopener noreferrer" {...rest}>{children}<span className="sr"> (opens in a new tab)</span></a>;
}

export function Heading({ eyebrow, title, text, mid, level: H = 'h2', id }) {
  return (
    <div className={`heading ${mid ? 'mid' : ''}`}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <H id={id}>{title}</H>
      {text && <p className="sub">{text}</p>}
    </div>
  );
}

export const Sec = ({ children, className = '', ...rest }) => <section className={`sec ${className}`} {...rest}>{children}</section>;

// The strip with waves at the top of inner pages. `bannerOnly`: the page has its own main heading.
export function Banner({ title, bannerOnly }) {
  const T = bannerOnly ? 'p' : 'h1';
  return (
    <section className="sec banner">
      <div className="banner-in"><div className="banner-waves" /><div className="banner-glow" /><T className="banner-title">{title}</T></div>
    </section>
  );
}

export const Loading = ({ page }) => <div className={`loading ${page ? 'page-load' : ''}`} role="status"><div className="spin" /><span className="sr">Loading…</span></div>;

export function Note({ kind = '', icon, children, ...rest }) {
  const name = icon || { bad: 'warning', warn: 'warning', good: 'circle-check' }[kind] || 'info';
  return <div className={`note ${kind}`} role={kind === 'bad' ? 'alert' : undefined} {...rest}><Icon name={name} size={20} /><div>{children}</div></div>;
}
export const ErrorNote = ({ error, retry }) => (error ? <Note kind="bad">{error.message || String(error)}{retry && <> <button type="button" className="link" onClick={retry}>Try again</button></>}</Note> : null);

export function Empty({ icon = 'info', title, children }) {
  return <div className="empty"><Icon name={icon} size={36} /><h3 style={{ fontSize: 22 }}>{title}</h3>{children && <div className="soft">{children}</div>}</div>;
}

// One labelled form field. `error` is shown under it and read out by screen readers.
export function Field({ label, hint, error, children, className = '' }) {
  const id = useId();
  const says = error ? `${id}-e` : hint ? `${id}-h` : undefined;
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': says })}
      {error ? <p className="err" id={`${id}-e`}>{error}</p> : hint ? <p className="hint" id={`${id}-h`}>{hint}</p> : null}
    </div>
  );
}
export const Input = ({ label, hint, error, className, ...rest }) => <Field label={label} hint={hint} error={error} className={className}>{(p) => <input className="input" {...p} {...rest} />}</Field>;
export const Select = ({ label, hint, error, className, children, ...rest }) => <Field label={label} hint={hint} error={error} className={className}>{(p) => <select className="input" {...p} {...rest}>{children}</select>}</Field>;
export const Area = ({ label, hint, error, className, ...rest }) => <Field label={label} hint={hint} error={error} className={className}>{(p) => <textarea className="input" {...p} {...rest} />}</Field>;

export function Password({ label = 'Password', hint, error, ...rest }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} hint={hint} error={error}>
      {(p) => (
        <div className="with-icon">
          <Icon name="lock" size={18} />
          <input className="input" type={show ? 'text' : 'password'} {...p} {...rest} style={{ paddingRight: 52 }} />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}><Icon name={show ? 'eye-off' : 'eye'} size={20} /></button>
        </div>
      )}
    </Field>
  );
}

export function Dialog({ title, onClose, width, children }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    const scroll = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = scroll; if (d?.open) d.close(); };
  }, []);
  return (
    <dialog ref={ref} style={width ? { '--w': `${width}px` } : undefined} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="dlg">
        <div className="dlg-head"><h2 id={id}>{title}</h2><button type="button" className="x" onClick={onClose} aria-label="Close"><Icon name="x" /></button></div>
        {children}
      </div>
    </dialog>
  );
}

// Tabs that also work with the arrow keys.
export function Tabs({ label, items, value, onChange, className = 'row g3 wrap-row center', render, itemClass = 'pill' }) {
  const refs = useRef({});
  const move = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const at = items.findIndex((i) => i.key === value);
    const next = items[(at + step + items.length) % items.length];
    onChange(next.key);
    refs.current[next.key]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={className} onKeyDown={move}>
      {items.map((i, n) => (
        <button key={i.key} ref={(el) => { refs.current[i.key] = el; }} type="button" role="tab" aria-selected={i.key === value} tabIndex={i.key === value ? 0 : -1} className={itemClass} onClick={() => onChange(i.key)}>
          {render ? render(i, n) : i.label}
        </button>
      ))}
    </div>
  );
}

// **bold** and plain web addresses inside our own texts.
export function Rich({ text }) {
  return String(text).split(/(\*\*[^*]+\*\*|https?:\/\/[^\s)]+[^\s).,])/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>;
    if (/^https?:\/\//.test(part)) return <Out key={i} to={part} className="link">{part}</Out>;
    return part;
  });
}
