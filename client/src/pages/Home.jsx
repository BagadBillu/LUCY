import { useState } from 'react';
import { APPROACH, FAQS, HERO, MISSION, STORY, STRENGTHS, VISION } from '@shared/content/home.js';
import { SERVICES } from '@shared/content/services.js';
import { ILLUSTRATION, PAST_LINE, RISK_LINE } from '@shared/site.js';
import { lumpsum, RETURN_LIMITS, sip } from '@shared/calc.js';
import { useApi, useApp } from '../lib/hooks.js';
import { niceDate, number } from '../lib/format.js';
import { BlogCard, NewsCard, ServiceCard } from '../components/cards.jsx';
import { Donut, GREEN } from '../components/Charts.jsx';
import ContactBlock from '../components/ContactBlock.jsx';
import FundTable from '../components/FundTable.jsx';
import GoalPlanner from '../components/GoalPlanner.jsx';
import Icon from '../components/Icon.jsx';
import Qr, { appLink } from '../components/Qr.jsx';
import Slider from '../components/Slider.jsx';
import Stores from '../components/Stores.jsx';
import Voices from '../components/Voices.jsx';
import { Btn, ErrorNote, Heading, Loading, Sec, Tabs } from '../components/ui.jsx';

function Hero() {
  const { site, user } = useApp();
  return (
    <Sec className="hero">
      <div className="hero-card">
        <div className="hero-shade" /><div className="hero-lines" />
        <div className="hero-top">
          <div className="wrap hero-row">
            <div className="hero-title"><p>{site.name}</p><h1>{HERO.title}</h1></div>
            <div className="hero-side"><p>{HERO.text}</p><Btn to={user?.role === 'client' ? '/invest' : '/registration'}>Start Investing</Btn></div>
          </div>
          <div className="hero-glow" />
        </div>
        <div className="hero-pic">
          <img src="/images/hero.webp" alt="Meeting with an investor" width="1920" height="922" fetchPriority="high" />
          <div className="seal" role="img" aria-label={`Trusted by investors since ${site.since}`}>
            <div>
              <svg viewBox="0 0 200 200" className="seal-text" aria-hidden="true"><defs><path id="seal-path" d="M100 100m-75 0a75 75 0 1 1 150 0a75 75 0 1 1-150 0" /></defs><text textAnchor="middle"><textPath href="#seal-path" startOffset="50%">Trusted by Investors Since {site.since}</textPath></text></svg>
              <span><Icon name="trophy" /></span>
            </div>
          </div>
        </div>
      </div>
    </Sec>
  );
}

// "₹90 crores" → small ₹, big 90, and "crores" joins the label, as on the original site
export function splitStat(value) {
  const m = /^(₹?)\s*([\d,.]+)\s*(\+?)\s*(.*)$/.exec(value);
  return m ? m.slice(1) : ['', value, '', ''];
}

function StatsPanel() {
  const { site } = useApp();
  if (!site.stats.length) return null;
  return (
    <dl className={`stats s${site.stats.length}`}>
      {site.stats.map((s) => {
        const [sign, big, plus, unit] = splitStat(s.value);
        return <div key={s.label}><Icon name="trophy" size={48} /><dd>{sign && <small>{sign}</small>}<b>{big}</b>{plus}</dd><dt>{unit} {s.label}</dt></div>;
      })}
    </dl>
  );
}

function About() {
  const { site } = useApp();
  return (
    <Sec>
      <div className="about">
        <div className="about-pic"><img src="/images/about.webp" alt={`The ${site.name} team at work`} width="600" height="600" loading="lazy" /></div>
        <div className="about-text">
          <div>
            <div><Heading eyebrow="About Us" title={`Know ${site.name}`} /><p className="soft clamp" style={{ '--lines': 6 }}>{STORY.join(' ')}</p></div>
            <Btn to="/about-us">Read our full story</Btn>
            <div className="grid c2"><div className="mv"><h3>Mission</h3><p>{MISSION}</p></div><div className="mv"><h3>Vision</h3><p>{VISION}</p></div></div>
          </div>
          <div className="product"><h2>Our Product</h2><div><img src="/images/mraxx-capital.webp" alt="Mraxx Capital – infinite growth, infinite possibilities" width="683" height="161" loading="lazy" /></div></div>
        </div>
      </div>
      <div className="stats-box"><div className="wrap"><StatsPanel /></div></div>
    </Sec>
  );
}

function Funds() {
  const { data, error, reload } = useApi('/funds/home');
  const [tab, setTab] = useState('equity');
  const now = data?.tabs.find((t) => t.key === tab);
  return (
    <Sec>
      <div className="wrap stack g8">
        <div className="head-row"><Heading title="Explore Various Mutual Funds" text="Compare historical returns across mutual funds to make informed investment decisions." /><Btn to="/performance/fund-performance">Explore More</Btn></div>
        <ErrorNote error={error} retry={reload} />
        {!data && !error && <Loading />}
        {data && (
          <div className="stack g5">
            <Tabs label="Type of fund" items={data.tabs} value={tab} onChange={setTab} className="fund-tabs" itemClass="fund-tab" render={(t, n) => <><b>0{n + 1}</b><span>{t.label}</span></>} />
            <FundTable funds={now.funds} caption={`${now.label} with the highest 5-year return`} />
            <p className="hint">{now.label} with the highest 5-year return among all Regular plans{tab === 'equity' ? ' (sector and theme funds left out)' : ''}, from official AMFI prices of {niceDate(data.asOf)}. 3 and 5-year returns are per year (CAGR). {PAST_LINE}</p>
          </div>
        )}
      </div>
    </Sec>
  );
}

function QuickCalculator() {
  const [kind, setKind] = useState('sip');
  const [amount, setAmount] = useState({ sip: 100000, lump: 100000 });
  const [years, setYears] = useState(5);
  const [rate, setRate] = useState(12);
  const r = kind === 'sip' ? sip(amount.sip, rate, years) : lumpsum(amount.lump, rate, years);
  const cards = [['Invested Amount', r.invested], ['Estimated Return', r.gain], ['Final Value', r.value]];
  return (
    <Sec>
      <div className="calc-bg">
        <div className="wrap stack g8">
          <Heading mid eyebrow="Tools" title="See How Your SIP Can Grow with Our Simple Calculator" />
          <div className="stack g5">
            <div className="grid c2" style={{ alignItems: 'center' }}>
              <div className="calc-card">
                <div className="toggle" role="group" aria-label="Type of investment"><button type="button" aria-pressed={kind === 'sip'} onClick={() => setKind('sip')}>SIP</button><button type="button" aria-pressed={kind === 'lump'} onClick={() => setKind('lump')}>Lumpsum</button></div>
                {kind === 'sip'
                  ? <Slider key="sip" label="Monthly Investment (Rs.)" value={amount.sip} onChange={(v) => setAmount({ ...amount, sip: v })} min={500} max={100000} step={500} money />
                  : <Slider key="lump" label="Total Investment (Rs.)" value={amount.lump} onChange={(v) => setAmount({ ...amount, lump: v })} min={5000} max={10000000} step={5000} money />}
                <Slider label="Time Period (Years)" value={years} onChange={setYears} min={1} max={40} unit="years" />
                <Slider label="Expected Return (%)" value={rate} onChange={setRate} min={RETURN_LIMITS.min} max={RETURN_LIMITS.max} step={0.5} unit="percent" />
              </div>
              <div className="calc-card ring"><Donut label="Final value" size={225} parts={[{ label: 'Invested', value: r.invested, color: GREEN }, { label: 'Return', value: r.gain, outline: true }]} /></div>
            </div>
            <div className="grid c3 calc-out" aria-live="polite">{cards.map(([t, v]) => <div key={t}><strong>{t}:</strong><p>Rs. {number(v)}</p></div>)}</div>
            <p className="hint tc">You choose the return (AMFI allows 2% to 13% here). It is an example, not a promise: mutual funds do not offer fixed or assured returns.</p>
          </div>
          <div className="row center"><Btn to="/tools/calculators">Try Other Financial Tools</Btn></div>
        </div>
      </div>
    </Sec>
  );
}

const Strengths = () => (
  <Sec>
    <div className="panel">
      <div className="wrap stack gx">
        <Heading mid eyebrow="Our Strengths" title="Why Investors Prefer Alpha Moneyplant" text={STRENGTHS.intro[0]} />
        <p className="lead"><strong>{STRENGTHS.intro[1]}</strong></p>
        <ol className="grid c2 strengths">{STRENGTHS.points.map((t, i) => <li key={t}><span aria-hidden="true">0{i + 1}</span><p>{t}</p></li>)}</ol>
        <div className="row center"><Btn to="/contact-us">Talk to Our Team</Btn></div>
      </div>
    </div>
  </Sec>
);

const PATHS = [['Debt Funds', 'landmark', 'debt'], ['Gold Funds', 'coins', 'gold'], ['Hybrid Funds', 'scale', 'hybrid'], ['Equity Funds', 'mutual-fund', 'equity']];
function Paths() {
  const [monthly, setMonthly] = useState(5000);
  const [years, setYears] = useState(10);
  return (
    <Sec>
      <div className="panel">
        <div className="wrap paths">
          <div className="stack g5">
            <Heading title="One Amount. Different Investment Paths." text="See how different investment options may grow over time based on the amount and duration you choose." />
            <div className="path-sliders"><Slider label="Monthly Investment" value={monthly} onChange={setMonthly} min={500} max={100000} step={500} money boxClass="strong" /><Slider label="Duration (Years)" value={years} onChange={setYears} min={1} max={30} unit="years" boxClass="strong" /></div>
            <Btn to="/registration">Start With Smart Investments</Btn>
          </div>
          <div className="path-cards" aria-live="polite">
            {PATHS.map(([name, icon, key]) => (
              <div className="path" key={key}><span className="path-ic"><i><Icon name={icon} size={30} /></i></span><h3>{name}</h3><p className="green bold">Rs. {number(sip(monthly, ILLUSTRATION[key].rate, years).value)}</p><p>at {ILLUSTRATION[key].rate}% annual return</p></div>
            ))}
          </div>
          <p className="hint span">Illustration only. The rates are the 10-year averages AMFI allows for each type of fund ({PATHS.map(([n, , k]) => `${n.replace(' Funds', '')}: ${ILLUSTRATION[k].basis}`).join('; ')}). Source: {ILLUSTRATION.source}. The risk of each type is different, and actual returns can be higher, lower or negative. {RISK_LINE}</p>
        </div>
      </div>
    </Sec>
  );
}

const Approach = () => (
  <Sec>
    <div className="panel">
      <div className="wrap stack gx">
        <Heading mid eyebrow="Getting Started" title="Our Investment Approach" text="Starting your investment journey with us is simple. Here’s what to expect:" />
        <div className="grid c2 approach">{APPROACH.map(([t, x], i) => <div key={t}><h3>{i + 1}. {t}</h3><p>{x}</p></div>)}</div>
        <div className="row center"><Btn to="/registration">Start your journey</Btn></div>
      </div>
    </div>
  </Sec>
);

function News() {
  const { data, error } = useApi('/news');
  const [tab, setTab] = useState('ipo');
  const tabs = data?.tabs.filter((t) => t.items.length) || [];
  const now = tabs.find((t) => t.key === tab) || tabs[0];
  if (error || (data && !tabs.length)) return null; // no internet: leave the section out
  return (
    <div className="edge">
      <section className="wrap stack g8">
        <div className="head-row news-head"><Heading eyebrow="News" title="Latest News & Updates" /><Btn to="/news">View All News</Btn></div>
        {!now ? <Loading /> : (
          <div className="stack g5">
            <Tabs label="Type of news" items={tabs} value={now.key} onChange={setTab} className="news-tabs" itemClass="news-tab" />
            <div className="news-grid"><NewsCard item={now.items[0]} kind="big" /><div className="stack g5">{now.items.slice(1, 4).map((i) => <NewsCard key={i.link} item={i} kind="row" />)}</div></div>
          </div>
        )}
      </section>
    </div>
  );
}

function AppSection() {
  const { site } = useApp();
  return (
    <section className="app-sec">
      <div className="app-card">
        <div className="wrap app-grid">
          <div className="app-pic"><img src="/images/phones.webp" alt="The portfolio and invest screens on two phones" width="768" height="860" loading="lazy" /></div>
          <div className="app-side">
            <Heading eyebrow="Access Our Investor App" title="Available for iOS & Android" text="Download our mobile app to track your portfolio, invest online, monitor your goals, and stay connected with your investments anytime." />
            <div className="app-qr"><div className="glass"><Qr text={appLink(site)} size={96} label={`${site.name} app QR code`} logo /></div><div><p className="bold">Scan to download</p><p className="soft">Available for Android and iPhone</p></div></div>
            <Stores site={site} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Blogs() {
  const { posts } = useApp();
  if (!posts.length) return null;
  return (
    <div className="edge">
      <div className="wrap stack g8">
        <div className="head-row"><Heading eyebrow="Blogs" title="Investment Insights That Keep You Informed" /><Btn to="/blogs">All Blogs</Btn></div>
        <div className="grid c2 blog-grid">{posts.slice(0, 4).map((p) => <BlogCard key={p.id} post={p} />)}</div>
      </div>
    </div>
  );
}

function Faqs() {
  const [open, setOpen] = useState(0);
  return (
    <section className="edge">
      <div className="wrap faq">
        <Heading mid eyebrow="FAQs" title="Questions Investors Often Ask" text="Find answers to common questions about mutual funds, insurance, retirement, and other financial services." />
        <div className="stack g4">
          {FAQS.map(([q, a], i) => (
            <div key={q} className={`qa ${open === i ? 'open' : ''}`}>
              <h3><button type="button" aria-expanded={open === i} aria-controls={`qa-${i}`} onClick={() => setOpen(open === i ? -1 : i)}><b>{i + 1}</b><span>{q}</span><Icon name={open === i ? 'minus' : 'plus'} size={20} /></button></h3>
              <div id={`qa-${i}`} className="qa-body" inert={open !== i}><div><p>{a}</p></div></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Sec><div className="wrap stack g6"><div className="head-row"><Heading eyebrow="Our Services" title="Our Financial Services for Different Needs" /><Btn to="/services">All Services</Btn></div><div className="grid c3">{SERVICES.slice(0, 6).map((s, i) => <ServiceCard key={s.slug} service={s} n={i + 1} />)}</div></div></Sec>
      <About />
      <GoalPlanner />
      <Funds />
      <QuickCalculator />
      <Voices />
      <Strengths />
      <Paths />
      <Approach />
      <News />
      <AppSection />
      <Blogs />
      <Faqs />
      <Sec><div className="panel"><div className="wrap"><ContactBlock heading={{ eyebrow: 'Get in Touch', title: 'Begin Your Financial Journey', text: 'Whether you have a specific goal or just don’t know where to start, reach out to us. We’ll take it from there.' }} /></div></div></Sec>
    </>
  );
}
