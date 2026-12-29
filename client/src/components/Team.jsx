// Team cards. Names and photos are added in the admin panel (Website content → Team).
import { TEAM_TEXT } from '@shared/content/home.js';
import { useApp } from '../lib/hooks.js';
import { Heading } from './ui.jsx';

// Shown until the first real person is added.
const FOUNDER = { id: 'founder', name: 'Founder & CEO', role: 'Alpha Moneyplant', about: 'Leads the company’s vision, strategy, and financial operations, with a focus on delivering trusted and customer-centric financial solutions.' };

// A person in suit and tie, standing in for a photo.
const Nobody = () => (
  <svg viewBox="0 0 304 304" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path fill="#fff" d="M112 196h80l22 14-46 94h-32L90 210Z" />
    <path fill="currentColor" d="M152 42c-40 0-60 28-59 64 .3 10-5 9-4 21 1.500 17 7 26 12 29 4 23 12 40 26 53 8 8 16 13 25 13s17-5 25-13c14-13 22-30 26-53 5-3 10.500-12 12-29 1-12-4.300-11-4-21 1-36-19-64-59-64ZM108 203c-8 14-29 19-52 25-31 8-48 18-56 27v49h140c-13-30-25-65-32-101ZM196 203c8 14 29 19 52 25 31 8 48 18 56 27v49H164c13-30 25-65 32-101ZM141 238l11-4 11 4 5 13-8 12 6 41h-28l6-41-8-12Z" />
  </svg>
);

export const TeamHeading = () => <Heading mid eyebrow="Team" title="Meet Our Expert Leadership" text={TEAM_TEXT} />;

export default function Team({ max }) {
  const { team } = useApp();
  const people = team.length ? team : [FOUNDER];
  return (
    <div className="grid c2 team">
      {people.slice(0, max).map((p) => (
        <article className="person" key={p.id}>
          <div className="person-pic">{p.photo ? <img src={p.photo} alt={p.name} loading="lazy" /> : <Nobody />}</div>
          <div className="person-text"><h3>{p.name}</h3><p className="pale">{p.role}</p>{p.about && <p className={max ? 'clamp' : ''} style={{ '--lines': 5 }}>{p.about}</p>}</div>
        </article>
      ))}
    </div>
  );
}
