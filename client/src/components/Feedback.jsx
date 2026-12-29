// The pink button on the right edge.
import { useState } from 'react';
import Icon from './Icon.jsx';
import { Dialog } from './ui.jsx';
import ContactForm from './ContactForm.jsx';

export default function Feedback() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="feedback" onClick={() => setOpen(true)} aria-haspopup="dialog"><span className="fb-label">Feedback</span><span className="fb-dot"><Icon name="message" size={22} /></span></button>
      {open && <Dialog title="Your feedback" onClose={() => setOpen(false)}><p className="soft">Tell us what you liked, or what we should do better.</p><ContactForm kind="feedback" button="Send Feedback" messageLabel="Your feedback" needMessage /></Dialog>}
    </>
  );
}
