// The box at the end of a page that invites people to get in touch.
import { Btn, Heading } from './ui.jsx';

const Closing = ({ title, text, cta, to = '/contact-us' }) => <div className="closing"><Heading mid title={title} text={text} /><Btn to={to}>{cta}</Btn></div>;
export default Closing;
