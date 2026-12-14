// Website enquiries (contact form, service pages, goal planner). Visible in the Admin panel.
import { Router } from 'express';
import { db } from '../db.js';

const router = Router();
const recent = new Map(); // ip -> timestamps, simple spam guard

router.post('/', (req, res) => {
  const ip = req.ip;
  const now = Date.now();
  const hits = (recent.get(ip) || []).filter((t) => now - t < 60 * 60 * 1000);
  if (hits.length >= 10) return res.status(429).json({ error: 'Too many requests. Please call or WhatsApp us instead.' });

  const { name, phone, email, service, message, website } = req.body || {};
  if (website) return res.json({ ok: true }); // honeypot field filled by bots
  if (!String(name || '').trim()) return res.status(400).json({ error: 'Please enter your name.' });
  if (!/^[6-9]\d{9}$/.test(String(phone || '').replace(/\D/g, '').slice(-10))) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
  }
  hits.push(now);
  recent.set(ip, hits);
  db.insert('enquiries', {
    name: String(name).trim().slice(0, 100),
    phone: String(phone).replace(/\D/g, '').slice(-10),
    email: String(email || '').trim().slice(0, 120),
    service: String(service || 'General').slice(0, 80),
    message: String(message || '').trim().slice(0, 2000),
    status: 'NEW',
  });
  res.status(201).json({ ok: true });
});

export default router;
