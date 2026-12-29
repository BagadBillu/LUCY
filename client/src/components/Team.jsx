// Team cards. Names and photos are added in the admin panel (Website content → Team).
import { TEAM_TEXT } from '@shared/content/home.js';
import { useApp } from '../lib/hooks.js';
import Icon from './Icon.jsx';
import { Heading } from './ui.jsx';

// Shown until the first real person is added.
const FOUNDER = { id: 'founder', name: 'Founder & CEO', role: 'Alpha Moneyplant', about: 'Leads the company’s vision, strategy, and financial operations, with a focus on delivering trusted and customer-centric financial solutions.' };

export const TeamHeading = () => <Heading mid eyebrow="Team" title="Meet Our Expert Leadership" text={TEAM_TEXT} />;

export default function Team({ max }) {
  const { team } = useApp();
  const people = team.length ? team : [FOUNDER];
  return (
    <div className="grid c2 team">
      {people.slice(0, max).map((p) => (
        <article className="person" key={p.id}>
          <div className="person-pic">{p.photo ? <img src={p.photo} alt={p.name} loading="lazy" /> : <Icon name="person" size={220} />}</div>
          <div className="person-text"><h3>{p.name}</h3><p className="pale">{p.role}</p>{p.about && <p className={max ? 'clamp' : ''} style={{ '--lines': 5 }}>{p.about}</p>}</div>
        </article>
      ))}
    </div>
  );
}
