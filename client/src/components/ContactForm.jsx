// Every form that sends a message to the office (contact, feedback, goal plan, service …).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { mobile as okMobile, email as okEmail } from '@shared/validate.js';
import { api, post } from '../api.js';
import { useApp } from '../lib/hooks.js';
import Icon from './Icon.jsx';
import { Btn, ErrorNote, Note } from './ui.jsx';

export function useCaptcha() {
  const [code, setCode] = useState(null);
  const [typed, setTyped] = useState('');
  const [failed, setFailed] = useState(false);
  const refresh = () => { setTyped(''); setFailed(false); return api('/captcha').then(setCode, () => setFailed(true)); };
  useEffect(() => { refresh(); }, []);
  return { code, typed, setTyped, refresh, failed };
}
export function CaptchaBox({ captcha }) {
  const { code, typed, setTyped, refresh, failed } = captcha;
  return (
    <div>
      <div className="captcha">
        {code ? <img src={`data:image/svg+xml,${encodeURIComponent(code.svg)}`} alt="Picture with a code. If you cannot read it, please call us." width="112" height="40" /> : <span className="cap-wait" />}
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Enter Captcha" aria-label="Type the code shown in the picture" autoComplete="off" autoCapitalize="characters" spellCheck="false" maxLength={8} required />
        <button type="button" onClick={refresh} aria-label="Show another code"><Icon name="refresh" size={18} /></button>
      </div>
      {failed && <p className="err">The code could not be loaded. Press the round arrow to try again.</p>}
    </div>
  );
}

const START = { name: '', phone: '', email: '', message: '', website: '' };

export default function ContactForm({ kind = 'contact', service, extra = '', button = 'Send Message', messageLabel = 'Leave us a message', needMessage, onSent, compact }) {
  const { user } = useApp();
  const [form, setForm] = useState(START);
  const [state, setState] = useState({});
  const captcha = useCaptcha();
  useEffect(() => { if (user) setForm((f) => ({ ...f, name: f.name || user.name, email: f.email || user.email, phone: f.phone || user.mobile })); }, [user]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function send(e) {
    e.preventDefault();
    if (state.busy) return;
    if (form.name.trim().length < 2) return setState({ error: { message: 'Please enter your full name.' } });
    if (!okMobile(form.phone)) return setState({ error: { message: 'Please enter a valid 10-digit mobile number.' } });
    if (form.email && !okEmail(form.email)) return setState({ error: { message: 'Please check your email address.' } });
    if (needMessage && form.message.trim().length < 3) return setState({ error: { message: 'Please write a short message.' } });
    setState({ busy: true });
    try {
      const r = await post('/enquiries', { ...form, message: [extra, form.message.trim()].filter(Boolean).join('\n\n'), kind, service, captchaId: captcha.code?.id, captcha: captcha.typed });
      setState({ done: r.ref });
      onSent?.(r);
    } catch (error) {
      setState({ error });
      captcha.refresh(); // a code can be used only once
    }
    return undefined;
  }

  if (state.done) return <Note kind="good"><p><b>Thank you, {form.name.trim().split(' ')[0]}. We have received your message.</b></p><p>Reference: {state.done}. We usually reply within 24 business hours.</p></Note>;
  return (
    <form className="stack g4" onSubmit={send} noValidate>
      <div className={compact ? 'stack g4' : 'grid c2'} style={{ gap: 16 }}>
        <input className="input" value={form.name} onChange={set('name')} placeholder="Full Name" aria-label="Full Name" autoComplete="name" maxLength={100} required />
        <input className="input" value={form.phone} onChange={set('phone')} placeholder="Mobile No." aria-label="Mobile No." type="tel" inputMode="tel" autoComplete="tel" maxLength={16} required />
      </div>
      <input className="input" value={form.email} onChange={set('email')} placeholder="Email address" aria-label="Email address" type="email" autoComplete="email" maxLength={254} />
      <textarea className="input" value={form.message} onChange={set('message')} placeholder={messageLabel} aria-label={messageLabel} rows={compact ? 3 : 4} maxLength={1500} />
      <div className="trap" aria-hidden="true"><label>Leave this empty<input tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} /></label></div>
      <CaptchaBox captcha={captcha} />
      <ErrorNote error={state.error} />
      <p className="hint">We use these details only to reply to you. See our <Link className="link" to="/privacy-policy">Privacy Policy</Link>.</p>
      <Btn type="submit" busy={state.busy}>{button}</Btn>
    </form>
  );
}
