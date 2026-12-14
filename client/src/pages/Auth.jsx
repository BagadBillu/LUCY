import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useApp } from '../components/AppContext.jsx';
import Logo from '../components/Logo.jsx';

export default function Auth({ mode }) {
  const signup = mode === 'signup';
  const [f, setF] = useState({ name: '', email: '', mobile: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { login } = useApp();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next')?.startsWith('/') ? params.get('next') : signup ? '/invest' : '/dashboard';
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const d = await api(`/auth/${signup ? 'register' : 'login'}`, { method: 'POST', body: f });
      login(d.token, d.user);
      nav(next, { replace: true });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <section className="section"><div className="container" style={{ maxWidth: 440 }}>
      <form className="card" onSubmit={submit}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}><Logo size={48} /></div>
        <h2 className="center">{signup ? 'Create your account' : 'Welcome back'}</h2>
        {error && <div className="alert alert-error">{error}</div>}
        {signup && <div className="field"><label>Full name</label><input value={f.name} onChange={set('name')} required autoComplete="name" /></div>}
        <div className="field"><label>Email</label><input type="email" value={f.email} onChange={set('email')} required autoComplete="email" /></div>
        {signup && <div className="field"><label>Mobile</label><input value={f.mobile} onChange={set('mobile')} inputMode="numeric" maxLength={10} required autoComplete="tel" /></div>}
        <div className="field"><label>Password</label><input type="password" value={f.password} onChange={set('password')} required minLength={signup ? 8 : 1} autoComplete={signup ? 'new-password' : 'current-password'} /></div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}</button>
        <p className="center small" style={{ marginTop: '1rem' }}>
          {signup ? <>Already have an account? <Link to={`/login?next=${encodeURIComponent(next)}`}>Log in</Link></> : <>New here? <Link to={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link></>}
        </p>
      </form>
    </div></section>
  );
}
