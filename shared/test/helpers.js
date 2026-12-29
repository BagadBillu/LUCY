// A complete copy of the website's rules running in memory, with a clock the tests can
// move and a small made-up fund list.
import { createHash, randomBytes } from 'node:crypto';
import { createEngine } from '../engine/index.js';
import { createDb } from '../memdb.js';
import { seedContent } from '../content/seed.js';

export const FUNDS = [
  { code: '100', name: 'Alpha Flexi Cap Fund', amc: 'Alpha', cat: 'flexi-cap', nav: 50, date: '2026-12-28', isin: 'INF1', min: 500, launch: '2010-01-01', r1: 5, r3: 12, r5: 15 },
  { code: '200', name: 'Beta ELSS Tax Saver Fund', amc: 'Beta', cat: 'elss', nav: 100, date: '2026-12-28', isin: 'INF2', min: 500, launch: '2010-01-01', r1: 8, r3: 11, r5: 16 },
  { code: '300', name: 'Gamma Liquid Fund', amc: 'Gamma', cat: 'liquid', nav: 2500.1234, date: '2026-12-28', isin: 'INF3', min: 5000, launch: '2010-01-01', r1: 6, r3: 6.5, r5: 5.5 },
  { code: '400', name: 'Delta Small Cap Fund', amc: 'Delta', cat: 'small-cap', nav: 20, date: '2026-12-28', isin: 'INF4', min: 100, launch: '2025-06-01', r1: 30, r3: null, r5: null },
  { code: '500', name: 'Epsilon Banking and PSU Debt Fund', amc: 'Epsilon', cat: 'banking-psu', nav: 30, date: '2026-12-28', isin: 'INF5', min: 1000, launch: '2012-06-01', r1: 6, r3: 7, r5: 6 },
];
const sha = (t) => createHash('sha256').update(t).digest('hex');

export function world({ start = '2026-12-29T06:00:00Z', mode = 'mock', exchange = {}, mail } = {}) {
  let clock = Date.parse(start);
  let saved = null;
  const now = () => clock;
  const navs = Object.fromEntries(FUNDS.map((f) => [f.code, { nav: f.nav, date: f.date, prev: f.nav * 0.99 }]));
  const db = createDb({ load: () => null, save: (s) => { saved = JSON.stringify(s); }, randomId: (n) => randomBytes(n).toString('hex'), now });
  seedContent(db);
  let n = 0;
  const ref = (p) => `${p}${++n}`;
  const adapter = (name) => ({
    name, mode: 'mock',
    registerClient: async () => ({ clientCode: name, status: 'ACTIVE' }),
    registerMandate: async () => ({ mandateId: ref('MD'), status: 'APPROVED' }),
    cancelMandate: async () => ({}),
    placeLumpsum: async () => ({ exchangeOrderNo: ref('ORD'), status: 'PAYMENT_PENDING' }),
    cancelOrder: async () => ({}),
    placeRedemption: async () => ({ exchangeOrderNo: ref('RED'), status: 'PAID' }),
    registerSip: async () => ({ exchangeSipRegNo: ref('SIP'), status: 'ACTIVE' }),
    pauseSip: async () => ({}), resumeSip: async () => ({}), cancelSip: async () => ({}),
    ...exchange,
  });
  const adapters = { BSE: adapter('BSE'), NSE: adapter('NSE') };
  const engine = createEngine({
    db, now, log: (e) => { if (e instanceof Error) throw e; },
    config: { secret: 's'.repeat(40), siteUrl: 'https://example.test', setupCode: 'SETUP123', exchangeMode: mode, defaultExchange: 'BSE', euin: '' },
    exchanges: ['BSE', 'NSE'], exchangeFor: (x) => adapters[x],
    hashPassword: async (p) => sha(p), checkPassword: async (p, h) => sha(p) === h,
    makeToken: (d) => Buffer.from(JSON.stringify(d)).toString('base64url'), readToken: (t) => { try { return JSON.parse(Buffer.from(t, 'base64url')); } catch { return null; } },
    digest: async (t) => sha(t), randomId: (k) => randomBytes(k).toString('hex'), randomDigits: (k) => '9'.repeat(k), random: Math.random,
    sendMail: mail,
    funds: {
      list: () => FUNDS, get: (c) => FUNDS.find((f) => f.code === c) || null, latest: (c) => navs[c] || null, asOf: () => '2026-12-28',
      history: async (c) => [{ date: '2025-12-26', nav: FUNDS.find((f) => f.code === c).nav * 0.9 }, { date: '2026-12-28', nav: navs[c].nav }],
      navFor: async (c, date) => { const l = navs[c]; return !l || l.date < date ? null : { nav: l.nav, date }; },
    },
  });
  const call = async (method, path, body, token) => {
    const [p, q] = path.split('?');
    const r = await engine.handle({ method, path: p, query: Object.fromEntries(new URLSearchParams(q || '')), body, token });
    return { status: r.status, ...r.body };
  };
  const w = {
    db, engine, call,
    get: (p, t) => call('GET', p, undefined, t), post: (p, b, t) => call('POST', p, b, t),
    saved: () => saved,
    setNav: (code, nav, date) => { navs[code] = { nav, date, prev: navs[code]?.nav ?? null }; },
    goto: (iso) => { clock = Date.parse(iso); },
    async client(i = 1, extra = {}) {
      const r = await w.post('/auth/register', { name: `Client ${i}`, email: `c${i}@example.com`, mobile: `98765432${String(i).padStart(2, '0')}`, pan: `ABCPE${String(1000 + i)}F`, password: 'Green-Tree-77', terms: true, ...extra });
      return r.token;
    },
    async investor(i = 1) {
      const t = await w.client(i);
      const r = await w.post('/investor', PROFILE, t);
      if (r.status !== 200) throw new Error(JSON.stringify(r));
      return t;
    },
    async admin() { return (await w.post('/auth/setup', { code: 'SETUP123', name: 'Owner', email: 'owner@example.com', mobile: '9000000001', password: 'Owner-Pass-55' })).token; },
    async buy(t, code, amount) {
      const o = (await w.post('/orders', { type: 'LUMPSUM', schemeCode: code, amount, accept: true }, t)).order;
      return (await w.post(`/orders/${o.id}/pay`, { outcome: 'success', method: 'UPI' }, t)).order;
    },
  };
  return w;
}
export const PROFILE = {
  fullName: 'Asha Verma', dob: '1990-05-10', taxStatus: 'Resident', occupation: 'Salaried', income: '₹5 – 10 lakh', address: '12 Station Road', city: 'Khandwa', state: 'Madhya Pradesh', pincode: '450001',
  bankAccount: '123456789012', ifsc: 'SBIN0001234', accountType: 'Savings', nomineeName: 'Ravi Verma', nomineeRelation: 'Spouse', fatca: true, kyc: true,
};
