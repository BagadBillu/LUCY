// "Voices of Our Happy Clients". Only real reviews added by the admin are shown.
// Until the first one is added, the two cards invite clients to write one.
import { useState } from 'react';
import { useApp, useWidth } from '../lib/hooks.js';
import ContactForm from './ContactForm.jsx';
import Icon from './Icon.jsx';
import { Leaves } from './Qr.jsx';
import { Dialog, Heading } from './ui.jsx';

function Card({ text, name, city, photo, icon, action, hidden }) {
  const [all, setAll] = useState(false);
  const long = text.length > 170;
  return (
    <li className="voice" aria-hidden={hidden || undefined} inert={hidden}>
      <span className="voice-q"><Icon name="quotes" size={36} /></span>
      <div className="stack g3">
        <div><p className={all || !long ? '' : 'clamp'}>{text}</p>{long && <button type="button" className="voice-more" onClick={() => setAll(!all)} aria-expanded={all}>{all ? 'Read Less' : 'Read More'}</button>}{action}</div>
        <span className="voice-pic">{photo ? <img src={photo} alt="" loading="lazy" /> : icon === 'leaf' ? <svg viewBox="-6 -4 76 72" width="46" aria-hidden="true"><Leaves /></svg> : <Icon name={icon || 'user'} size={34} />}</span>
        <p className="semi green">{name}{city ? `, ${city}` : ''}</p>
      </div>
    </li>
  );
}

export default function Voices() {
  const { testimonials, site } = useApp();
  const two = useWidth('(min-width: 768px)');
  const [at, setAt] = useState(0);
  const [write, setWrite] = useState(false);
  const view = two ? 2 : 1;
  const real = testimonials.length > 0;
  const cards = real ? testimonials : [
    { id: 'ask', name: 'Are you our client?', icon: 'message', text: 'A review should come from a real client, in their own words. If you invest with us, please tell us how it has been.', action: <button type="button" className="voice-more" onClick={() => setWrite(true)}>Share Your Experience</button> },
    { id: 'promise', name: `Our promise at ${site.name}`, icon: 'leaf', text: 'No rushed sales and no hidden charges. We explain every cost before you invest, and we stay reachable after you do.' },
  ];
  const last = Math.max(cards.length - view, 0);
  const now = Math.min(at, last);
  return (
    <section className="edge">
      <div className="wrap voices">
        <Heading mid eyebrow="Happy Clients" title="Voices of Our Happy Clients" text="See how we have helped investors achieve financial clarity and confidence." />
        <div className="voice-box">
          <div className="voice-view"><ul style={{ transform: `translateX(calc(${now} * (100% + 20px) / -${view}))` }}>{cards.map((c, i) => <Card key={c.id} {...c} hidden={i < now || i >= now + view} />)}</ul></div>
          {last > 0 && <div className="voice-nav"><button type="button" aria-label="Previous review" onClick={() => setAt(now === 0 ? last : now - 1)}><Icon name="back" size={16} /></button><button type="button" aria-label="Next review" onClick={() => setAt(now === last ? 0 : now + 1)}><Icon name="go" size={16} /></button></div>}
        </div>
      </div>
      {write && <Dialog title="Share your experience" onClose={() => setWrite(false)}><p className="soft">Good or bad, we want to know. We will ask you before showing it on this website.</p><ContactForm kind="feedback" service="Client review" button="Send" messageLabel="Your experience with us" needMessage /></Dialog>}
    </section>
  );
}
