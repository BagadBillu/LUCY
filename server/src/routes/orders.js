import { Router } from 'express';
import { db } from '../db.js';
import { config } from '../config.js';
import { requireAuth } from '../auth.js';
import { getExchange, EXCHANGES } from '../exchanges/index.js';
import { investorFor } from './investor.js';
import { latestNav } from './funds.js';

const router = Router();
router.use(requireAuth);

const round2 = (n) => Math.round(n * 100) / 100;

// Stamp duty is deducted from the amount before units are allotted.
export function splitAmount(amount) {
  const net = round2(amount / (1 + config.stampDutyRate));
  return { gross: amount, stampDuty: round2(amount - net), net };
}

function nextSipDate(day) {
  const now = new Date();
  // First instalment at least ~10 days out so the mandate can activate.
  const d = new Date(now.getFullYear(), now.getMonth(), day);
  while (d.getTime() - now.getTime() < 10 * 86400000) d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
}

router.get('/', (req, res) => {
  const mine = (r) => r.userId === req.user.id;
  const orders = db.all('orders', mine).reverse();
  const sips = db.all('sips', mine).reverse();
  const holdings = {};
  for (const o of orders.filter((o) => o.status === 'ALLOTTED')) {
    const h = (holdings[o.schemeCode] ||= { schemeCode: o.schemeCode, schemeName: o.schemeName, invested: 0, units: 0 });
    h.invested = round2(h.invested + o.amount);
    h.units = Math.round((h.units + (o.units || 0)) * 1000) / 1000;
  }
  res.json({ orders, sips, holdings: Object.values(holdings) });
});

router.post('/', async (req, res, next) => {
  try {
    const inv = investorFor(req.user.id);
    if (!inv) return res.status(400).json({ error: 'Complete your investor profile (KYC & bank) first.' });

    const { type, schemeCode, schemeName, consent } = req.body || {};
    const amount = Number(req.body?.amount);
    const exchange = EXCHANGES.includes(req.body?.exchange) ? req.body.exchange : config.defaultExchange;

    if (!['LUMPSUM', 'SIP'].includes(type)) return res.status(400).json({ error: 'Choose Lumpsum or SIP.' });
    if (!/^\d{3,7}$/.test(String(schemeCode || ''))) return res.status(400).json({ error: 'Choose a fund.' });
    if (!consent) return res.status(400).json({ error: 'Please accept the declaration to continue.' });
    const min = type === 'SIP' ? config.minSip : config.minLumpsum;
    if (!Number.isFinite(amount) || amount < min || amount > 10000000 || Math.round(amount) !== amount) {
      return res.status(400).json({ error: `Amount must be a whole number of at least ₹${min}. (The fund's own minimum may be higher.)` });
    }

    const ex = getExchange(exchange);
    const base = {
      userId: req.user.id,
      exchange,
      schemeCode: String(schemeCode),
      schemeName: String(schemeName || '').slice(0, 200),
      amount,
      arn: config.arn.primary,
      euin: config.arn.euin,
      mode: config.exchangeMode,
    };

    if (type === 'LUMPSUM') {
      const split = splitAmount(amount);
      const order = db.insert('orders', { ...base, type, ...split, status: 'CREATED' });
      const r = await ex.placeLumpsum({ orderId: order.id, investor: inv, order });
      return res.status(201).json({ order: db.update('orders', order.id, r) });
    }

    const sipDay = Number(req.body?.sipDay);
    if (!Number.isInteger(sipDay) || sipDay < 1 || sipDay > 28) return res.status(400).json({ error: 'SIP date must be between 1 and 28.' });
    const mandate = db
      .all('mandates', (m) => m.userId === req.user.id && m.exchange === exchange && m.status === 'APPROVED')
      .find((m) => m.maxAmount >= amount);
    if (!mandate) {
      return res.status(400).json({ error: `Set up an auto-debit mandate on ${exchange} of at least ₹${amount} first.`, needMandate: true });
    }
    const sip = db.insert('sips', { ...base, type, sipDay, startDate: nextSipDate(sipDay), mandateId: mandate.mandateId, status: 'CREATED' });
    const r = await ex.registerSip({ investor: inv, sip, mandate });
    res.status(201).json({ sip: db.update('sips', sip.id, r) });
  } catch (e) {
    next(e);
  }
});

router.post('/sips/:id/cancel', async (req, res, next) => {
  try {
    const sip = db.find('sips', (s) => s.id === req.params.id && s.userId === req.user.id);
    if (!sip) return res.status(404).json({ error: 'SIP not found.' });
    if (sip.status === 'CANCELLED') return res.json({ sip });
    const r = await getExchange(sip.exchange).cancelSip({ sip });
    res.json({ sip: db.update('sips', sip.id, r) });
  } catch (e) {
    next(e);
  }
});

// Sandbox-only: simulates the client completing payment on the exchange gateway.
router.post('/:id/mock-pay', async (req, res, next) => {
  try {
    if (config.exchangeMode !== 'mock') return res.status(404).json({ error: 'Not available.' });
    const order = db.find('orders', (o) => o.id === req.params.id && o.userId === req.user.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.status !== 'PAYMENT_PENDING') return res.json({ order });
    if (req.body?.outcome === 'fail') return res.json({ order: db.update('orders', order.id, { status: 'PAYMENT_FAILED' }) });
    let nav = null;
    try {
      nav = await latestNav(order.schemeCode);
    } catch {
      /* fund data offline – allot without units */
    }
    const units = nav ? Math.round((order.net / nav.nav) * 1000) / 1000 : null;
    res.json({
      order: db.update('orders', order.id, { status: 'ALLOTTED', nav: nav?.nav ?? null, navDate: nav?.date ?? null, units }),
    });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', (req, res) => {
  const order = db.find('orders', (o) => o.id === req.params.id && o.userId === req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  res.json({ order });
});

export default router;
