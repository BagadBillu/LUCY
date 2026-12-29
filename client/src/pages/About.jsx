import { MISSION, STORY, VALUES, VISION } from '@shared/content/home.js';
import { PARTNER_SITES } from '@shared/site.js';
import { useApp } from '../lib/hooks.js';
import Closing from '../components/Closing.jsx';
import Icon from '../components/Icon.jsx';
import Team, { TeamHeading } from '../components/Team.jsx';
import { Banner, Btn, Heading, Out } from '../components/ui.jsx';
import { splitStat } from './Home.jsx';

function Stats() {
  const { site } = useApp();
  return (
    <dl className="counts">
      {site.stats.map((s) => {
        const [sign, big, plus, unit] = splitStat(s.value);
        const n = /^\d{4,}$/.test(big) ? Number(big).toLocaleString('en-IN') : big;
        return <div key={s.label}><Icon name="trophy" size={48} /><dd>{sign && <small>{sign}</small>}<b>{n}</b>{plus && <i>{plus}</i>}</dd><dt>{unit} {s.label}</dt></div>;
      })}
    </dl>
  );
}

// Fund houses and insurers by name. Their logos may only be shown with their written approval.
function Partners() {
  const { site } = useApp();
  const names = [...site.amcs, ...site.insurers];
  if (!names.length) return null;
  const tiles = (copy) => names.map((n) => (
    <li key={n} aria-hidden={copy || undefined}>{PARTNER_SITES[n] ? <Out to={PARTNER_SITES[n]} tabIndex={copy ? -1 : undefined}>{n}</Out> : <span>{n}</span>}</li>
  ));
  return (
    <div className="stack g8">
      <Heading mid eyebrow="Our Partners" title="Trusted by India’s Leading Financial Institutions" text="We collaborate with reputed and reliable financial partners to provide our clients with a wide choice of investment solutions and long-term value." />
      <div className="partners"><ul style={{ '--time': `${names.length * 4}s` }}>{tiles(false)}{tiles(true)}</ul></div>
      <p className="hint tc">We distribute the schemes of the mutual funds named here ({site.amcs.length}). The information on this website covers only the products we distribute; other suitable products may be available from others.</p>
    </div>
  );
}

export default function About() {
  const { site } = useApp();
  const cards = [['Mission', 'mission', MISSION], ['Vision', 'vision', VISION], ['Values', 'values', VALUES]];
  return (
    <>
      <Banner title="About Us" />
      <section className="inner">
        <div className="wrap stack g8">
          <div className="heading"><p className="eyebrow">About Us</p><h2>Know {site.name}</h2><div className="soft">{STORY.map((t) => <p key={t}>{t}</p>)}</div></div>
          <Stats />
        </div>
        <div className="wrap flat stack g8">
          <Heading mid eyebrow="About Us" title="Our Mission, Vision & Values" text="Discover what drives us forward — our mission to empower, our vision for the future, and the values that define every step we take." />
          <div className="grid c3 mvv">{cards.map(([t, icon, x]) => <div key={t}><span><Icon name={icon} size={56} /></span><h3>{t}</h3><p>{x}</p></div>)}</div>
        </div>
        <div className="wrap stack gx">
          <TeamHeading />
          <Team max={2} />
          <div className="row center"><Btn to="/teams">Explore All Team</Btn></div>
        </div>
        <div className="wrap flat"><Partners /></div>
        <div className="wrap"><Closing title="Ready to take control of your financial future?" text="Contact us today to learn more about our services and to talk to one of our experienced team members." cta="Get in touch" /></div>
      </section>
    </>
  );
}
