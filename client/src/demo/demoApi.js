// Demo mode: an in-browser stand-in for the API server, so the whole site can run
// as a single HTML file (e.g. on a phone) with no backend. Data stays on this device.
import snapshot from './snapshot.json';
import { storage } from '../storage.js';

const KEY = 'amp_demo_db';
const STAMP = 0.00005;
const EMPTY = () => ({ users: [], investors: [], mandates: [], orders: [], sips: [], enquiries: [] });

const read = () => { try { return { ...EMPTY(), ...JSON.parse(storage.get(KEY) || '{}') } } catch { return EMPTY(); } };
const write = (db) => storage.set(KEY, JSON.stringify(db));
const id = (p) => `${p}_${Math.random().toString(16).slice(2, 10)}${Date.now().toString(16).slice(-4)}`;
const now = () => new Date().toISOString();
const ref = (p) => `${p}${Date.now().toString().slice(-8)}${Math.floor(100 + Math.random() * 900)}`;
const round2 = (n) => Math.round(n * 100) / 100;
const mask = (a) => (a ? 'XXXX' + String(a).slice(-4) : '');

function fail(message, status = 400, extra = {}) {
  const e = new Error(message);
  e.status = status;
  e.data = { error: message, ...extra };
  throw e;
}

const pubUser = ({ password, ...u }) => ({ ...u, isAdmin: true }); // every demo user can see the admin panel
const view = (inv) => { if (!inv) return null; const { bankAccount, ...r } = inv; return { ...r, bankAccountMasked: mask(bankAccount) }; };

async function fundDetail(code) {
  try {
    const r = await fetch(`https://api.mfapi.in/mf/${code}`, { signal: AbortSignal.timeout(8000) });
    const d = await r.json();
    if (d?.meta?.scheme_name && d.data?.length) return { meta: d.meta, data: d.data.slice(0, 1300) };
  } catch { /* offline or blocked: use snapshot */ }
  const s = snapshot.navs[code];
  if (s) return { meta: s.meta, data: s.data.map(([date, nav]) => ({ date, nav })) };
  fail('This fund isn\'t in the offline preview. Try one from Top Funds.', 404);
}

function nextSipDate(day) {
  const n = new Date();
  const d = new Date(n.getFullYear(), n.getMonth(), day);
  while (d.getTime() - n.getTime() < 10 * 86400000) d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
}

export async function demoApi(fullPath, method, body = {}, token) {
  const [path, qs] = fullPath.split('?');
  const q = new URLSearchParams(qs || '');
  const db = read();
  const user = db.users.find((u) => u.id === token);
  const auth = () => user || fail('Please log in.', 401);
  let m;

  // ── public ──
  if (path === '/meta') return { mode: 'demo', defaultExchange: 'BSE', exchanges: ['BSE', 'NSE'], arn: { primary: 'ARN-361392', euin: '' }, stampDutyRate: STAMP, minLumpsum: 100, minSip: 100, snapshotDate: snapshot.asOf };
  if (path === '/funds/search') {
    const words = (q.get('q') || '').toLowerCase().replace(/[^a-z0-9& ]/g, ' ').split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return snapshot.index.filter(([, n]) => { const lc = n.toLowerCase(); return words.every((w) => lc.includes(w)); })
      .slice(0, 250).map(([schemeCode, schemeName]) => ({ schemeCode, schemeName }));
  }
  if (path === '/funds/top') return snapshot.top[q.get('category')] || fail('Choose a category');
  if ((m = path.match(/^\/funds\/(\d+)$/))) return fundDetail(m[1]);
  if (path === '/enquiries' && method === 'POST') {
    if (!String(body.name || '').trim()) fail('Please enter your name.');
    const phone = String(body.phone || '').replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(phone)) fail('Please enter a valid 10-digit mobile number.');
    db.enquiries.push({ id: id('enq'), createdAt: now(), name: body.name.trim(), phone, email: body.email || '', service: body.service || 'General', message: body.message || '', status: 'NEW' });
    write(db);
    return { ok: true };
  }

  // ── auth ──
  if (path === '/auth/register') {
    const { name, email, mobile, password } = body;
    if (!name?.trim()) fail('Name is required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) fail('Enter a valid email.');
    if (!/^[6-9]\d{9}$/.test(mobile || '')) fail('Enter a valid 10-digit Indian mobile number.');
    if ((password || '').length < 8) fail('Password must be at least 8 characters.');
    if (db.users.find((u) => u.email === email.toLowerCase())) fail('An account with this email already exists.', 409);
    const u = { id: id('use'), createdAt: now(), name: name.trim(), email: email.toLowerCase(), mobile, password };
    db.users.push(u);
    write(db);
    return { token: u.id, user: pubUser(u) };
  }
  if (path === '/auth/login') {
    const u = db.users.find((x) => x.email === String(body.email || '').toLowerCase() && x.password === body.password);
    if (!u) fail('Incorrect email or password.', 401);
    return { token: u.id, user: pubUser(u) };
  }
  if (path === '/auth/me') return { user: pubUser(auth()) };

  // ── investor ──
  if (path === '/investor' && method === 'GET') {
    auth();
    return { investor: view(db.investors.find((i) => i.userId === user.id)), mandates: db.mandates.filter((x) => x.userId === user.id) };
  }
  if (path === '/investor' && method === 'POST') {
    auth();
    const b = body;
    const pan = String(b.pan || '').toUpperCase().trim();
    const ifsc = String(b.ifsc || '').toUpperCase().trim();
    const errors = [];
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) errors.push('PAN must look like ABCDE1234F.');
    if (!b.fullName?.trim()) errors.push('Full name (as per PAN) is required.');
    if (!b.dob) errors.push('Date of birth is required.');
    if (!/^\d{9,18}$/.test(String(b.bankAccount || ''))) errors.push('Bank account number should be 9–18 digits.');
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) errors.push('IFSC must look like HDFC0001234.');
    if (!b.address?.trim() || !/^\d{6}$/.test(String(b.pincode || ''))) errors.push('Address and 6-digit PIN code are required.');
    if (!b.nomineeOptOut && !b.nomineeName?.trim()) errors.push('Add a nominee or choose to opt out.');
    if (!b.fatcaIndianTaxResident) errors.push('Please confirm the FATCA declaration.');
    if (!b.kycConfirmed) errors.push('Please confirm your KYC status.');
    if (errors.length) fail(errors.join(' '));
    const inv = { ...b, pan, ifsc, userId: user.id, registrations: { BSE: { clientCode: `BSE-${pan}` }, NSE: { clientCode: `NSE-${pan}` } } };
    const i = db.investors.findIndex((x) => x.userId === user.id);
    if (i >= 0) db.investors[i] = { ...db.investors[i], ...inv }; else db.investors.push({ id: id('inv'), createdAt: now(), ...inv });
    write(db);
    return { investor: view(db.investors.find((x) => x.userId === user.id)) };
  }
  if (path === '/investor/mandate') {
    auth();
    if (!db.investors.find((i) => i.userId === user.id)) fail('Complete your investor profile first.');
    const mandate = { id: id('man'), createdAt: now(), userId: user.id, exchange: body.exchange || 'BSE', mandateId: ref('MD'), status: 'APPROVED', maxAmount: Number(body.maxAmount), authUrl: null };
    db.mandates.push(mandate);
    write(db);
    return { mandate };
  }

  // ── orders ──
  if (path === '/orders' && method === 'GET') {
    auth();
    const mine = (r) => r.userId === user.id;
    const orders = db.orders.filter(mine).reverse();
    const holdings = {};
    for (const o of orders.filter((o) => o.status === 'ALLOTTED')) {
      const h = (holdings[o.schemeCode] ||= { schemeCode: o.schemeCode, schemeName: o.schemeName, invested: 0, units: 0 });
      h.invested = round2(h.invested + o.amount);
      h.units = Math.round((h.units + (o.units || 0)) * 1000) / 1000;
    }
    return { orders, sips: db.sips.filter(mine).reverse(), holdings: Object.values(holdings) };
  }
  if (path === '/orders' && method === 'POST') {
    auth();
    if (!db.investors.find((i) => i.userId === user.id)) fail('Complete your investor profile (KYC & bank) first.');
    const amount = Number(body.amount);
    if (!body.consent) fail('Please accept the declaration to continue.');
    if (!Number.isFinite(amount) || amount < 100 || Math.round(amount) !== amount) fail('Amount must be a whole number of at least ₹100.');
    const base = { id: id(body.type === 'SIP' ? 'sip' : 'ord'), createdAt: now(), userId: user.id, exchange: body.exchange, schemeCode: String(body.schemeCode), schemeName: body.schemeName, amount, arn: 'ARN-361392', mode: 'demo' };
    if (body.type === 'LUMPSUM') {
      const net = round2(amount / (1 + STAMP));
      const o = { ...base, type: 'LUMPSUM', gross: amount, net, stampDuty: round2(amount - net), status: 'PAYMENT_PENDING', exchangeOrderNo: ref('ORD'), paymentUrl: `/pay/${base.id}` };
      db.orders.push(o);
      write(db);
      return { order: o };
    }
    const mandate = db.mandates.find((x) => x.userId === user.id && x.exchange === body.exchange && x.maxAmount >= amount);
    if (!mandate) fail(`Set up an auto-debit mandate on ${body.exchange} of at least ₹${amount} first.`, 400, { needMandate: true });
    const s = { ...base, type: 'SIP', sipDay: Number(body.sipDay), startDate: nextSipDate(Number(body.sipDay)), mandateId: mandate.mandateId, status: 'ACTIVE', exchangeSipRegNo: ref('SIP') };
    db.sips.push(s);
    write(db);
    return { sip: s };
  }
  if ((m = path.match(/^\/orders\/sips\/(\w+)\/cancel$/))) {
    auth();
    const s = db.sips.find((x) => x.id === m[1] && x.userId === user.id) || fail('SIP not found.', 404);
    s.status = 'CANCELLED';
    write(db);
    return { sip: s };
  }
  if ((m = path.match(/^\/orders\/(\w+)\/mock-pay$/))) {
    auth();
    const o = db.orders.find((x) => x.id === m[1] && x.userId === user.id) || fail('Order not found.', 404);
    if (o.status === 'PAYMENT_PENDING') {
      if (body.outcome === 'fail') o.status = 'PAYMENT_FAILED';
      else {
        let nav = null;
        try { const d = await fundDetail(o.schemeCode); nav = { nav: Number(d.data[0].nav), date: d.data[0].date }; } catch { /* no nav */ }
        Object.assign(o, { status: 'ALLOTTED', nav: nav?.nav ?? null, navDate: nav?.date ?? null, units: nav ? Math.round((o.net / nav.nav) * 1000) / 1000 : null });
      }
      write(db);
    }
    return { order: o };
  }
  if ((m = path.match(/^\/orders\/(\w+)$/))) {
    auth();
    return { order: db.orders.find((x) => x.id === m[1] && x.userId === user.id) || fail('Order not found.', 404) };
  }

  // ── admin ──
  if (path === '/admin/summary') {
    auth();
    const name = (uid) => db.users.find((u) => u.id === uid)?.name || '—';
    const active = db.sips.filter((s) => s.status === 'ACTIVE');
    return {
      totals: {
        clients: db.users.length, kycProfiles: db.investors.length,
        lumpsumAllotted: db.orders.filter((o) => o.status === 'ALLOTTED').reduce((s, o) => s + o.amount, 0),
        activeSips: active.length, sipBookMonthly: active.reduce((s, x) => s + x.amount, 0),
        newEnquiries: db.enquiries.filter((e) => e.status === 'NEW').length,
      },
      clients: db.users.map((u) => { const inv = db.investors.find((i) => i.userId === u.id); return { ...pubUser(u), pan: inv?.pan || '', bank: inv ? `${inv.ifsc} ${mask(inv.bankAccount)}` : '', profileDone: !!inv }; }).reverse(),
      orders: db.orders.map((o) => ({ ...o, clientName: name(o.userId) })).reverse(),
      sips: db.sips.map((s) => ({ ...s, clientName: name(s.userId) })).reverse(),
      enquiries: [...db.enquiries].reverse(),
    };
  }
  if ((m = path.match(/^\/admin\/enquiries\/(\w+)$/))) {
    auth();
    const e = db.enquiries.find((x) => x.id === m[1]) || fail('Not found', 404);
    e.status = body.status;
    write(db);
    return { enquiry: e };
  }
  fail('Not found', 404);
}
