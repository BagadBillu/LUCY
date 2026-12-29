// One page for each of the nine services. The texts are in shared/content/services.js.
import { COMMISSION, PAST_LINE, RISK_LINE } from '@shared/site.js';
import { Link } from 'react-router-dom';
import Closing from '../components/Closing.jsx';
import Icon from '../components/Icon.jsx';
import { Banner, Btn, Heading } from '../components/ui.jsx';

function Cards({ look, cards }) {
  return (
    <div className={`tiles ${look}`}>
      {cards.map(([icon, title, text]) => <div key={title}>{look !== 'plain' && <span className="tile-ic"><Icon name={icon} size={look === 'raised' ? 40 : 30} strokeWidth={1.25} /></span>}<h3>{title}</h3><p>{text}</p></div>)}
    </div>
  );
}

function Block({ look, block }) {
  const { eyebrow, title, text, next, cards } = block;
  return (
    <div className={`stack ${look === 'plain' ? 'g6' : look === 'raised' ? 'gap-lg' : 'gx'}`}>
      <div className={`heading mid ${look === 'raised' ? '' : 'plain-eyebrow'}`}>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {[text].flat().filter(Boolean).map((t) => <p key={t} className="sub">{t}</p>)}
        {next && <h3 className="sub next">{next}</h3>}
      </div>
      <Cards look={look} cards={cards} />
    </div>
  );
}

const simpleParts = (s) => [{ look: 'icons', blocks: [
  { eyebrow: 'Fund Types', title: `Explore Different ${s.name} Options`, text: 'Each type offers distinct benefits for various investment goals.', cards: s.types },
  { eyebrow: 'Key Features', title: 'Why Choose This Service', text: 'Explore the unique advantages this service provides.', cards: s.features },
] }];

export default function Service({ service: s }) {
  const cta = s.cta || { label: 'Read More', to: `/contact-us?service=${encodeURIComponent(s.name)}` };
  return (
    <>
      <Banner title={s.name} bannerOnly />
      <article className="inner">
        <div className="wrap svc-top">
          <div className="svc-pic"><img src={`/images/service-${s.image}.webp`} alt="" width="640" height="582" style={{ '--ratio': s.ratio }} fetchPriority="high" /></div>
          <div className="stack g3"><h1>{s.title || s.name}</h1>{s.intro.map((t) => <p key={t}>{t}</p>)}<Btn to={cta.to}>{cta.label}</Btn></div>
        </div>
        {s.why && (
          <div className="wrap flat why">
            <div><h2>{s.why.title}</h2><p>{s.why.text}</p></div>
            <div className="why-box"><h3>{s.why.boxTitle}</h3><ol>{s.why.points.map((t, i) => <li key={t}>{i + 1}. {t}</li>)}</ol></div>
          </div>
        )}
        {(s.parts || simpleParts(s)).map((part, i) => (
          <div key={i} className={`wrap stack ${part.look === 'plain' ? 'part-plain' : 'part'}`}>{part.blocks.map((b) => <Block key={b.title} look={part.look} block={b} />)}</div>
        ))}
        <div className="wrap end stack g5">
          <Closing title={s.closing.title} text={s.closing.text} cta={s.closing.cta} to={`/contact-us?service=${encodeURIComponent(s.name)}`} />
          {s.risk && <p className="hint tc">{RISK_LINE} {PAST_LINE} We distribute Regular Plans and the fund house pays us a commission of {COMMISSION[2][1]} a year on equity funds. See our <Link className="link" to="/commission-disclosures">commission disclosures</Link>.</p>}
          {s.note && <p className="hint tc">{s.note}</p>}
        </div>
      </article>
    </>
  );
}
