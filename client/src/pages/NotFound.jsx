// Shown for an address that does not exist.
import { useTitle } from '../lib/hooks.js';
import { Banner, Btn, Heading } from '../components/ui.jsx';

export default function NotFound() {
  useTitle('Page not found');
  return <><Banner title="Page not found" /><section className="inner"><div className="wrap stack g5" style={{ alignItems: 'center' }}><Heading mid title="This page does not exist" text="The address may have changed or been typed incorrectly." /><div className="row g3 wrap-row center"><Btn to="/">Go to Home</Btn><Btn to="/contact-us" arrow={false} className="ghost">Contact Us</Btn></div></div></section></>;
}
