import { SERVICES } from '@shared/content/services.js';
import { ServiceCard } from '../components/cards.jsx';
import { Banner, Heading, Sec } from '../components/ui.jsx';

export default function Services() {
  return (
    <>
      <Banner title="Services" />
      <Sec><div className="wrap stack g6"><Heading eyebrow="Our Services" title="Our Financial Services for Different Needs" /><div className="grid c3">{SERVICES.map((s, i) => <ServiceCard key={s.slug} service={s} n={i + 1} />)}</div></div></Sec>
    </>
  );
}
