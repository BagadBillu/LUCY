// Email, phone and address cards, the message form and the map.
import { useApp, useSeen } from '../lib/hooks.js';
import { mapLink, phoneText } from '../lib/format.js';
import ContactForm from './ContactForm.jsx';
import Icon from './Icon.jsx';
import { Heading, Out } from './ui.jsx';

export function ContactCards() {
  const { site } = useApp();
  return (
    <div className="grid c3">
      <div className="ct-card"><span><Icon name="mails-fill" size={20} /></span><div><p>Email</p><a href={`mailto:${site.email}`}>{site.email}</a></div></div>
      <div className="ct-card"><span><Icon name="phone-fill" size={20} /></span><div><p>Phone</p>{site.phones.map((p) => <a key={p} href={`tel:${p}`}>{phoneText(p)}</a>)}</div></div>
      <div className="ct-card"><span><Icon name="map-fill" size={20} /></span><div><p>Address</p><Out to={mapLink(site.mapQuery)}>{site.address}</Out></div></div>
    </div>
  );
}

export function OfficeMap({ tall }) {
  const { site } = useApp();
  const [ref, seen] = useSeen();
  return (
    <div className={`map ${tall ? 'tall' : ''}`} ref={ref}>
      {__DEMO__
        ? <div className="map-off"><Icon name="map-pin" size={36} /><p>{site.address}</p><Out className="link" to={mapLink(site.mapQuery)}>Open in Google Maps</Out></div>
        : seen && <iframe title={`Map of ${site.name}`} src={`https://www.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />}
    </div>
  );
}

export default function ContactBlock({ heading }) {
  return (
    <div className="stack g8">
      <ContactCards />
      <div className="ct-form"><Heading {...heading} /><ContactForm /></div>
      <OfficeMap />
    </div>
  );
}
