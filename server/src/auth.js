import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { db } from './db.js';

export const signToken = (user) =>
  jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: '7d' });

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please log in.' });
  try {
    const { sub } = jwt.verify(token, config.jwtSecret);
    const user = db.find('users', (u) => u.id === sub);
    if (!user) return res.status(401).json({ error: 'Account not found.' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired. Please log in again.' });
  }
}

export const isAdmin = (user) => config.adminEmails.includes(user.email);

export function requireAdmin(req, res, next) {
  requireAuth(req, res, () => (isAdmin(req.user) ? next() : res.status(403).json({ error: 'Admins only.' })));
}

export const publicUser = ({ passwordHash, ...u }) => ({ ...u, isAdmin: isAdmin(u) });
