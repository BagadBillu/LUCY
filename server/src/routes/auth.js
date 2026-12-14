import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
import { signToken, requireAuth, publicUser } from '../auth.js';

const router = Router();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE = /^[6-9]\d{9}$/;

router.post('/register', async (req, res) => {
  const { name, email, mobile, password } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ error: 'Name is required.' });
  if (!EMAIL.test(email || '')) return res.status(400).json({ error: 'Enter a valid email.' });
  if (!MOBILE.test(mobile || '')) return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' });
  if ((password || '').length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  const lower = email.toLowerCase();
  if (db.find('users', (u) => u.email === lower)) return res.status(409).json({ error: 'An account with this email already exists.' });
  const user = db.insert('users', {
    name: name.trim(),
    email: lower,
    mobile,
    passwordHash: await bcrypt.hash(password, 10),
  });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = db.find('users', (u) => u.email === String(email || '').toLowerCase());
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

export default router;
