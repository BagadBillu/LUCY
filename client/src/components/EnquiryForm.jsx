import { useState } from 'react';
import { api } from '../api.js';

export default function EnquiryForm({ service = 'General', title = 'Request a call back', defaultMessage = '' }) {
  const [f, setF] = useState({ name: '', phone: '', email: '', message: defaultMessage, website: '' });
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setState('busy');
    setError('');
    try {
      await api('/enquiries', { method: 'POST', body: { ...f, service } });
      setState('done');
    } catch (err) {
      setError(err.message);
      setState('idle');
    }
  }

  if (state === 'done') {
    return (
      <div className="card center">
        <div className="icon-badge" style={{ margin: '0 auto 1rem' }}>✓</div>
        <h3>Thank you, {f.name.split(' ')[0]}!</h3>
        <p className="muted" style={{ margin: 0 }}>We&apos;ll call you on {f.phone} within one working day.</p>
      </div>
    );
  }

  return (
    <form className="card" onSubmit={submit}>
      <h3>{title}</h3>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="field"><label>Name</label><input value={f.name} onChange={set('name')} required autoComplete="name" /></div>
      <div className="field"><label>Mobile</label><input value={f.phone} onChange={set('phone')} inputMode="tel" required autoComplete="tel" /></div>
      <div className="field"><label>Email (optional)</label><input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></div>
      <div className="field"><label>Message</label><textarea rows="3" value={f.message} onChange={set('message')} /></div>
      <input type="text" name="website" value={f.website} onChange={set('website')} tabIndex="-1" autoComplete="off" style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true" />
      <button className="btn btn-primary btn-block" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Submit'}</button>
    </form>
  );
}
