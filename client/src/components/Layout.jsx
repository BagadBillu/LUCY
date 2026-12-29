// The frame around every page: ticker, header and menu, footer and the floating buttons.
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { SERVICES } from '@shared/content/services.js';
import { DOCUMENTS } from '@shared/content/legal.js';
import { RISK_LINE } from '@shared/site.js';
import { useApi, useApp } from '../lib/hooks.js';
import { mapLink, niceDate, phoneText, whatsappLink } from '../lib/format.js';
import Icon from './Icon.jsx';
import { Btn, Out } from './ui.jsx';
import Search from './Search.jsx';
import Feedback from './Feedback.jsx';
import Qr, { appLink } from './Qr.jsx';

export const SERVICE_LINKS = SERVICES.map((s) => [s.name, `/${s.slug}`]);
export const TOOL_LINKS = [['Calculators', '/tools/calculators'], ['Financial Health', '/tools/financial-health'], ['Risk Profile', '/tools/risk-profile'], ['Useful Links', '/tools/useful-links'], ['Pay Premium Online', '/tools/pay-premium-online'], ['Fund Performance', '/performance/fund-performance'], ['News', '/news'], ['Top Funds', '/tools/top-funds']];
const MEDIA_LINKS = [['Gallery', '/gallery?src=gallery'], ['Videos', '/gallery?src=video']];
export const homeOf = (user) => (user.role === 'client' ? '/dashboard' : '/admin');

function Ticker() {
  const { data } = useApi('/ticker');
  const items = data?.items || [];
  const show = (n, d) => n.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const chips = (hidden) => items.map((t) => (
    <span className="chip" key={t.name} aria-hidden={hidden || undefined}>
      <b>{t.name}</b><span>{show(t.price, t.digits)}</span>
      <span className={t.change < 0 ? 'down' : 'up'}>{t.change < 0 ? '' : '+'}{show(t.change, t.digits)} ({t.pct.toFixed(2)}%)</span>
    </span>
  ));
  return (
    <div className="ticker" role="region" aria-label="Market prices, may be delayed">
      {items.length > 0 && <div className="ticker-run" style={{ '--time': `${items.length * 5}s` }}>{chips(false)}{chips(true)}</div>}
    </div>
  );
}

// Opens by pointing with a mouse, by tapping, and by keyboard. A tap must not open and close it at once.
function useHoverMenu() {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const byMouse = useRef(false);
  return {
    open, setOpen, box,
    area: {
      ref: box,
      onPointerEnter: (e) => { byMouse.current = e.pointerType === 'mouse'; if (byMouse.current) setOpen(true); },
      onPointerLeave: (e) => { if (e.pointerType === 'mouse') { byMouse.current = false; setOpen(false); } },
      onKeyDown: (e) => { if (e.key === 'Escape' && open) { setOpen(false); box.current.querySelector('button').focus(); } },
      onBlur: (e) => { if (!byMouse.current && !box.current.contains(e.relatedTarget)) setOpen(false); },
    },
    press: () => setOpen((o) => (byMouse.current ? true : !o)),
  };
}

function Drop({ label, links, here }) {
  const { open, setOpen, area, press } = useHoverMenu();
  useEffect(() => { setOpen(false); }, [here, setOpen]);
  return (
    <div className="drop" {...area}>
      <button type="button" aria-expanded={open} aria-haspopup="true" className={links.some(([, to]) => here.startsWith(to.split('?')[0])) ? 'here' : ''} onClick={press}>{label}<Icon name="chevron-down" size={16} /></button>
      {open && <div className="drop-box"><div>{links.map(([t, to]) => <Link key={to} to={to} onClick={() => setOpen(false)}>{t}</Link>)}</div></div>}
    </div>
  );
}

function Header() {
  const { user, signOut } = useApp();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const drawer = useRef(null);
  useEffect(() => { setMenu(false); setSearch(false); }, [pathname]);
  useEffect(() => {
    const d = drawer.current;
    if (menu && !d.open) d.showModal();
    if (!menu && d.open) d.close();
    document.documentElement.classList.toggle('no-scroll', menu);
  }, [menu]);
  const nav = ({ isActive }) => (isActive ? 'on' : '');
  const account = user ? homeOf(user) : '/login';
  return (
    <>
      <header className="header">
        <div className="bar">
          <Link to="/" className="logo" aria-label="Alpha Moneyplant – home"><img src="/images/logo.webp" alt="Alpha Moneyplant – Grow with us" width="417" height="150" /></Link>
          <nav className="nav" aria-label="Main menu">
            <NavLink to="/" end className={nav}>Home</NavLink>
            <NavLink to="/about-us" className={nav}>About Us</NavLink>
            <Drop label="Services" links={SERVICE_LINKS} here={pathname} />
            <Drop label="Tools" links={TOOL_LINKS} here={pathname} />
            <NavLink to="/blogs" className={nav}>Blogs</NavLink>
            <Drop label="Media" links={MEDIA_LINKS} here={pathname} />
            <NavLink to="/contact-us" className={nav}>Contact Us</NavLink>
          </nav>
          <div className="bar-end">
            <button type="button" className="ic" onClick={() => setSearch(true)} aria-label="Search funds"><Icon name="search" size={20} /></button>
            {user
              ? <><Btn arrow={false} onClick={signOut}>Logout</Btn><Btn to={account}>{user.role === 'client' ? 'My Portfolio' : 'Admin Panel'}</Btn></>
              : <><Btn to="/login" arrow={false}>Login</Btn><Btn to="/registration">Sign Up</Btn></>}
          </div>
          <div className="bar-small">
            <button type="button" className="ic green" onClick={() => setSearch(true)} aria-label="Search funds"><Icon name="search" size={21} /></button>
            <Link to={account} className="ic green" aria-label={user ? 'My account' : 'Login'}><Icon name="account" size={24} /></Link>
            <button type="button" className="ic" onClick={() => setMenu(true)} aria-label="Open menu" aria-expanded={menu}><Icon name="menu" size={28} /></button>
          </div>
        </div>
      </header>
      <dialog ref={drawer} className="drawer" aria-label="Menu" onCancel={(e) => { e.preventDefault(); setMenu(false); }} onClose={() => setMenu(false)} onClick={(e) => { if (e.target === drawer.current) setMenu(false); }}>
        <div className="drawer-in">
          <div className="drawer-top"><img src="/images/logo.webp" alt="" width="417" height="150" /><button type="button" className="ic" onClick={() => setMenu(false)} aria-label="Close menu"><Icon name="x" size={26} /></button></div>
          <nav aria-label="Phone menu">
            <NavLink to="/" end className={nav}>Home</NavLink>
            <NavLink to="/about-us" className={nav}>About Us</NavLink>
            <NavLink to="/blogs" className={nav}>Blogs</NavLink>
            {[['Services', SERVICE_LINKS], ['Tools', TOOL_LINKS], ['Media', MEDIA_LINKS]].map(([t, links]) => (
              <details key={t} name="menu"><summary>{t}<Icon name="chevron-down" size={18} /></summary>{links.map(([n, to]) => <Link key={to} to={to} onClick={() => setMenu(false)}>{n}</Link>)}</details>
            ))}
            <NavLink to="/contact-us" className={nav}>Contact Us</NavLink>
          </nav>
          <div className="drawer-end">
            {user
              ? <><Btn to={account} arrow={false} className="wide light">{user.role === 'client' ? 'My Portfolio' : 'Admin Panel'}</Btn><Btn arrow={false} className="wide light" onClick={() => { setMenu(false); signOut(); }}>Logout</Btn></>
              : <><Btn to="/login" arrow={false} className="wide light">Login</Btn><Btn to="/registration" arrow={false} className="wide light">Sign Up</Btn></>}
          </div>
        </div>
      </dialog>
      {search && <Search onClose={() => setSearch(false)} />}
    </>
  );
}

const QUICK = [['Home', '/'], ['About Us', '/about-us'], ['Contact Us', '/contact-us'], ['Blogs', '/blogs'], ['Financial Calculator', '/tools/calculators'], ['Privacy Policy', '/privacy-policy'], ['Commission Disclosures', '/commission-disclosures']];
const LEGAL = [['Risk Factors', '/risk-factors'], ['Terms & Conditions', '/terms-conditions'], ['SID/SAI/KIM', DOCUMENTS.schemeDocuments], ['Code of Conduct', DOCUMENTS.codeOfConduct], ['Investor Grievance Redressal', '/investor-grievance-redressal'], ['Important Links', '/important-links'], ['SEBI Circulars', DOCUMENTS.sebiCirculars]];
const slashDate = (iso) => iso.split('-').reverse().join('/');

export function ArnLines({ site }) {
  return site.arns.map((a) => (
    <span key={a.arn} className="arn">{a.arn.replace('-', ' - ')}{a.from && a.till ? ` (${slashDate(a.from)} to ${slashDate(a.till)})` : ''}{site.arns.length > 1 && a.holder ? ` – ${a.holder}` : ''} </span>
  ));
}

function Footer() {
  const { site, meta } = useApp();
  const social = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['x', 'X'], ['linkedin', 'LinkedIn']].filter(([k]) => site.social[k]);
  return (
    <footer className="footer">
      <div className="foot-in">
        <div className="foot-cols">
          <div>
            <img src="/images/logo.webp" alt="Alpha Moneyplant" width="200" height="72" loading="lazy" />
            <p className="foot-about">Step into the world of Alpha Moneyplant, where your financial journey is not just about numbers but about the hopes, dreams, and aspirations that matter to you.</p>
          </div>
          <div className="foot-services"><h2>Services</h2><ul>{SERVICE_LINKS.map(([t, to]) => <li key={to}><Link to={to}>{t}</Link></li>)}</ul></div>
          <div><h2>Quick Links</h2><ul>{QUICK.map(([t, to]) => <li key={to}><Link to={to}>{t}</Link></li>)}</ul></div>
          <div>
            <h2>Contact Us</h2>
            <ul className="foot-contact">
              <li><span><Icon name="phone-fill" size={16} /></span><div>{site.phones.map((p) => <a key={p} href={`tel:${p}`}>{phoneText(p)}</a>)}</div></li>
              <li><span><Icon name="mail-fill" size={16} /></span><div><a href={`mailto:${site.email}`}>{site.email}</a></div></li>
              <li><span><Icon name="pin-fill" size={16} /></span><div><Out to={mapLink(site.mapQuery)}>{site.address}</Out></div></li>
            </ul>
          </div>
        </div>
        {social.length > 0 && <div className="foot-social">{social.map(([k, n]) => <a key={k} href={site.social[k]} target="_blank" rel="noopener noreferrer" aria-label={`${n} (opens in a new tab)`}><Icon name={k === 'x' ? 'xcom' : k} size={18} /></a>)}</div>}
        <div className="foot-legal">
          <p>{site.name} is an {site.tagline}. <ArnLines site={site} /></p>
          <ul>{LEGAL.map(([t, to]) => <li key={t}>{/^https|\.pdf$/.test(to) ? <Out to={to}>{t}</Out> : <Link to={to}>{t}</Link>}</li>)}</ul>
          <p>Disclaimer: {RISK_LINE} The NAVs of the schemes may go up or down depending upon the factors and forces affecting the securities market including the fluctuations in the interest rates. The past performance of the mutual funds is not necessarily indicative of future performance of the schemes. The Mutual Fund is not guaranteeing or assuring any dividend under any of the schemes and the same is subject to the availability and adequacy of distributable surplus.</p>
          <p>{site.name} makes no warranties or representations, express or implied, on products offered through the platform of {site.name}. It accepts no liability for any damages or losses, however caused, in connection with the use of, or on the reliance of its product or related services. Terms and conditions of the website are applicable. Investments in Securities markets are subject to market risks, read all the related documents carefully before investing.</p>
          {meta?.navDate && <p className="muted small">Fund prices (NAV) are from AMFI, as on {niceDate(meta.navDate)}.</p>}
        </div>
        <div className="foot-marks">
          <Out to="https://www.amfiindia.com/" className="mark"><b>AMFI</b><span>Association of Mutual Funds in India</span></Out>
          <p><ArnLines site={site} /></p>
          <Out to="https://www.mutualfundssahihai.com/" className="mark sahi"><b>Mutual Funds</b><span>Sahi Hai</span></Out>
        </div>
        <p className="foot-copy">© {new Date().getFullYear()} {site.name}{site.company ? ` & ${site.company}` : ''} All Rights Reserved.</p>
      </div>
    </footer>
  );
}

function Floating() {
  const { site } = useApp();
  const { open, area, press } = useHoverMenu();
  return (
    <div className="floats">
      <div className="qr" {...area}>
        <button type="button" className="qr-btn" onClick={press} aria-expanded={open} aria-label="Get the app"><Icon name="qr" size={30} /></button>
        <div className={`qr-pop ${open ? 'open' : ''}`} inert={!open}>
          <div className="tc"><p className="qr-cap">Scan to Download</p><p className="qr-name">{site.name} App</p></div>
          <div className="qr-code"><Qr text={appLink(site)} size={136} label={`${site.name} app download QR code`} logo /></div>
          <div className="qr-stores"><a href={site.app.ios} target="_blank" rel="noopener noreferrer"><Icon name="apple" size={18} />iOS</a><a href={site.app.android} target="_blank" rel="noopener noreferrer"><Icon name="play_store" size={18} />Android</a></div>
        </div>
      </div>
      {site.whatsapp && <a className="wa" href={whatsappLink(site.whatsapp, 'Hello Alpha Moneyplant, I would like to know more.')} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp (opens in a new tab)"><Icon name="whatsapp" size={28} /></a>}
    </div>
  );
}

// Pages where orders are placed or shown.
const MONEY_PAGES = /^\/(dashboard|invest|pay|profile|admin|stocks)(\/|$)/;

export default function Layout({ children }) {
  const { meta } = useApp();
  const { pathname } = useLocation();
  return (
    <>
      <a href="#main" className="skip">Skip to the page</a>
      <Ticker />
      <Header />
      {meta?.mode === 'mock' && MONEY_PAGES.test(pathname) && <p className="practice">Practice mode: orders on this website are for testing only and no real money moves.</p>}
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
      <Feedback />
      <Floating />
    </>
  );
}
