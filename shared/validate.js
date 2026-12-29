// Input checks used on the form AND again on the server. Each returns clean text or null.
import { ageOn, isIsoDate } from './dates.js';

// Turns any input into trimmed, length-limited text without control characters.
export function text(value, max = 200) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  // eslint-disable-next-line no-control-regex
  return String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '').trim().slice(0, max);
}
const match = (value, pattern, max) => {
  const t = text(value, max);
  return pattern.test(t) ? t : null;
};

export const email = (v) => match(typeof v === 'string' ? v.toLowerCase() : '', /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/, 254);

// Accepts 9876543210, +91 98765 43210, 09876543210 -> 9876543210
export function mobile(v) {
  let d = text(v, 20).replace(/[^\d]/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

// 4th letter of a PAN shows the holder type; only individuals (P) and HUFs (H) can sign up online.
export const pan = (v) => match(typeof v === 'string' ? v.toUpperCase().replace(/\s/g, '') : '', /^[A-Z]{3}[PH][A-Z]\d{4}[A-Z]$/, 10);
export const ifsc = (v) => match(typeof v === 'string' ? v.toUpperCase().replace(/\s/g, '') : '', /^[A-Z]{4}0[A-Z0-9]{6}$/, 11);
export const accountNumber = (v) => match(typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s/g, '') : '', /^\d{9,18}$/, 18);
export const pincode = (v) => match(v, /^[1-9]\d{5}$/, 6);

export function dob(v, today) {
  if (!isIsoDate(v) || v > today) return null;
  const age = ageOn(v, today);
  return age >= 0 && age <= 110 ? v : null;
}
export const isAdult = (d, today) => ageOn(d, today) >= 18;

// Password rules: length matters most. bcrypt reads only the first 72 bytes, so cap it there.
export function passwordProblem(v, { email: mail = '', name = '' } = {}) {
  if (typeof v !== 'string' || v.length < 8) return 'Password must be at least 8 characters.';
  if (new TextEncoder().encode(v).length > 72) return 'Password is too long (72 characters at most).';
  if (/^(.)\1+$/.test(v) || /^(password|12345678|87654321|qwertyui|iloveyou|moneyplant)\d*$/i.test(v)) return 'That password is too easy to guess. Please choose another.';
  if (!/[a-z]/i.test(v) || !/[^a-z]/i.test(v)) return 'Use letters and at least one number or symbol.';
  const low = v.toLowerCase();
  if ((mail && low === mail.toLowerCase()) || (name && low === name.toLowerCase())) return 'Password cannot be your name or email.';
  return null;
}

export const maskTail = (v, keep = 4) => (v ? `XXXX${String(v).slice(-keep)}` : '');
export const maskPan = (v) => (v ? `${v.slice(0, 2)}XXXXX${v.slice(-3)}` : '');

// Only same-site paths may be used after login ("/dashboard"), never "//evil.com" or "/\evil.com".
export function safeNext(v, fallback = '/dashboard') {
  if (typeof v !== 'string' || !/^\/(?![\\/])[^\\\u0000-\u001F]*$/.test(v)) return fallback;
  return v;
}
