import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useApp } from './AppContext.jsx';
import { SITE } from '../config/site.js';

const LINKS = [
  ['/services', 'Services'],
  ['/mutual-funds', 'Mutual Funds'],
  ['/tools', 'Tools'],
  ['/stocks', 'Stocks'],
  ['/charges', 'Charges'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
];

export default function Header() {
  const { user, meta, logout } = useApp();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [loc.pathname]);

  return (
    <>
      <div className="topbar">
        <div className="container">
          <span>AMFI-registered Mutual Fund Distributor · {SITE.distributors.map((d) => d.arn).join(' · ')}</span>
          <span><a href={`tel:${SITE.phone.replace(/\s/g, '')}`} style={{ color: 'inherit' }}>{SITE.phone}</a> · <a href={`mailto:${SITE.email}`} style={{ color: 'inherit' }}>{SITE.email}</a></span>
        </div>
      </div>
      {meta?.mode === 'demo' && (
        <div className="sandbox-banner">
          Demo preview: sign-ups and orders are simulated and saved only on this device. Fund data as of {meta.snapshotDate} where live data is unavailable.
        </div>
      )}
      {meta?.mode === 'mock' && (
        <div className="sandbox-banner">
          Sandbox mode: orders are simulated and no money moves. Switch <code>EXCHANGE_MODE=live</code> once BSE/NSE credentials are connected.
        </div>
      )}
      <header className={`header${open ? ' open' : ''}`}>
        <div className="container">
          <Link to="/" className="brand"><Logo /> {SITE.name}</Link>
          <div className="menu">
          <nav className="nav">
            {LINKS.map(([to, label]) => (
              <NavLink key={to} to={to}>{label}</NavLink>
            ))}
          </nav>
          <div className="nav-cta">
            {user ? (
              <>
                {user.isAdmin && <Link to="/admin" className="btn btn-ghost btn-sm">Admin</Link>}
                <Link to="/dashboard" className="btn btn-outline btn-sm">My Portfolio</Link>
                <button className="btn btn-ghost btn-sm" onClick={logout}>Log out</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
                <Link to="/signup" className="btn btn-primary btn-sm">Start investing</Link>
              </>
            )}
          </div>
          </div>
          <button className="menu-btn" aria-label="Menu" onClick={() => setOpen((o) => !o)}>{open ? '✕' : '☰'}</button>
        </div>
      </header>
    </>
  );
}
