// Protection shared by every request: limits, headers, sign-in cookie, same-site check.
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from './config.js';

// ── Passwords and sign-in tokens ──
const COST = 11;
const decoy = bcrypt.hashSync(crypto.randomBytes(12).toString('hex'), COST);
export const hashPassword = (p) => bcrypt.hash(p, COST);
// For an unknown user a decoy is checked, so the reply takes equally long.
export async function checkPassword(p, hash) {
  const ok = await bcrypt.compare(String(p), hash || decoy);
  return ok && !!hash;
}
const KEEP_DAYS = 7;
export const makeToken = (data) => jwt.sign(data, config.secret, { algorithm: 'HS256', expiresIn: `${KEEP_DAYS}d` });
export function readToken(token) {
  try { return jwt.verify(token, config.secret, { algorithms: ['HS256'] }); } catch { return null; }
}
export const digest = async (text) => crypto.createHmac('sha256', config.secret).update(text).digest('hex');

// The token sits in a cookie that page scripts cannot read and other sites cannot send.
const COOKIE = 'amp_session';
const cookieOptions = (req) => ({ httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/api' });
export const setSession = (req, res, token) => res.cookie(COOKIE, token, { ...cookieOptions(req), maxAge: KEEP_DAYS * 86400000 });
export const clearSession = (req, res) => res.clearCookie(COOKIE, cookieOptions(req));
export function sessionOf(req) {
  const found = String(req.headers.cookie || '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`));
  return found ? found.slice(COOKIE.length + 1) : null;
}

// Changes are accepted only from our own pages.
export function sameSiteOnly(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const { origin, host } = req.headers;
  let ok = !origin;
  if (origin) { try { ok = new URL(origin).host === host; } catch { ok = false; } }
  if (req.headers['sec-fetch-site'] === 'cross-site') ok = false;
  return ok ? next() : res.status(403).json({ error: 'This request did not come from our website.' });
}

// ── Limits ── counts per key in a sliding window; old entries are cleared regularly.
export function createLimiter({ max, minutes, message }) {
  const hits = new Map();
  const span = minutes * 60000;
  const recent = (key) => (hits.get(key) || []).filter((t) => Date.now() - t < span);
  setInterval(() => { for (const k of hits.keys()) { const r = recent(k); if (r.length) hits.set(k, r); else hits.delete(k); } }, 5 * 60000).unref();
  return {
    blocked: (key) => recent(key).length >= max,
    hit: (key) => { hits.set(key, [...recent(key), Date.now()].slice(-max)); if (hits.size > 50000) hits.delete(hits.keys().next().value); },
    forgive: (key) => hits.set(key, recent(key).slice(0, -1)),
    clear: (key) => hits.delete(key),
    reply: (res) => res.status(429).set('Retry-After', String(minutes * 60)).json({ error: message }),
  };
}

export function securityHeaders(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Content-Security-Policy': [
      "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "font-src 'self'", "img-src 'self' data: https:", "connect-src 'self'",
      'frame-src https://www.google.com https://www.youtube-nocookie.com', "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
    ].join('; '),
  });
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=15552000');
  next();
}
