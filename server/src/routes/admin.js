// Owner / staff panel: see every client, order, SIP and enquiry.
import { Router } from 'express';
import { db } from '../db.js';
import { requireAdmin, publicUser } from '../auth.js';

const router = Router();
router.use(requireAdmin);

const mask = (a) => (a ? 'XXXX' + String(a).slice(-4) : '');

router.get('/summary', (_req, res) => {
  const users = db.all('users');
  const investors = db.all('investors');
  const orders = db.all('orders');
  const sips = db.all('sips');
  const byId = Object.fromEntries(users.map((u) => [u.id, u]));
  const name = (id) => byId[id]?.name || '—';
  const allotted = orders.filter((o) => o.status === 'ALLOTTED');
  res.json({
    totals: {
      clients: users.length,
      kycProfiles: investors.length,
      lumpsumAllotted: allotted.reduce((s, o) => s + o.amount, 0),
      activeSips: sips.filter((s) => s.status === 'ACTIVE').length,
      sipBookMonthly: sips.filter((s) => s.status === 'ACTIVE').reduce((s, x) => s + x.amount, 0),
      newEnquiries: db.all('enquiries', (e) => e.status === 'NEW').length,
    },
    clients: users.map((u) => {
      const inv = investors.find((i) => i.userId === u.id);
      return { ...publicUser(u), pan: inv?.pan || '', bank: inv ? `${inv.ifsc} ${mask(inv.bankAccount)}` : '', profileDone: !!inv };
    }).reverse(),
    orders: orders.map((o) => ({ ...o, clientName: name(o.userId) })).reverse(),
    sips: sips.map((s) => ({ ...s, clientName: name(s.userId) })).reverse(),
    enquiries: db.all('enquiries').reverse(),
  });
});

router.post('/enquiries/:id', (req, res) => {
  const status = ['NEW', 'CONTACTED', 'CLOSED'].includes(req.body?.status) ? req.body.status : null;
  if (!status) return res.status(400).json({ error: 'Invalid status' });
  const e = db.update('enquiries', req.params.id, { status });
  if (!e) return res.status(404).json({ error: 'Not found' });
  res.json({ enquiry: e });
});

export default router;
