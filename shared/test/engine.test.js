import test from 'node:test';
import assert from 'node:assert/strict';
import { world, PROFILE } from './helpers.js';

const is = (r, status, words) => { assert.equal(r.status, status, JSON.stringify(r)); if (words) assert.match(r.error || '', words); return r; };

// ── Accounts ──
test('sign-up always makes a client, whatever the request says', async () => {
  const w = world();
  const r = is(await w.post('/auth/register', { name: 'Eve', email: 'owner@example.com', mobile: '9876543211', pan: 'ABCPE1111F', password: 'Green-Tree-77', terms: true, role: 'admin' }), 201);
  assert.equal(r.user.role, 'client');
  is(await w.get('/admin/summary', r.token), 403);
  assert.ok(!JSON.stringify(r).includes('ABCPE1111F') && !JSON.stringify(r).includes('passwordHash'));
});
test('sign-up needs real details and refuses a second account', async () => {
  const w = world();
  await w.client(1);
  const good = { name: 'Bob', email: 'b@example.com', mobile: '9876500000', pan: 'ABCPE9999F', password: 'Green-Tree-77', terms: true };
  is(await w.post('/auth/register', { ...good, pan: 'nope' }), 400, /PAN/); is(await w.post('/auth/register', { ...good, terms: false }), 400, /accept/i);
  is(await w.post('/auth/register', { ...good, password: 12345678 }), 400); is(await w.post('/auth/register', { ...good, email: { a: 1 } }), 400);
  is(await w.post('/auth/register', { ...good, email: 'C1@example.com' }), 409); is(await w.post('/auth/register', { ...good, mobile: '+91 9876543201' }), 409);
  is(await w.post('/auth/register', { ...good, pan: 'abcpe1001f' }), 409);
  for (const junk of [null, 'text', [], 5]) is(await w.post('/auth/register', junk), 400);
  const both = await Promise.all([w.post('/auth/register', good), w.post('/auth/register', good)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 409]); // a double click makes one account
});
test('sign-in: password, role, mobile number and switched-off accounts', async () => {
  const w = world();
  await w.client(1);
  const ok = is(await w.post('/auth/login', { username: 'c1@example.com', password: 'Green-Tree-77', role: 'client' }), 200);
  is(await w.post('/auth/login', { username: '98765 43201', password: 'Green-Tree-77' }), 200);
  is(await w.post('/auth/login', { username: 'c1@example.com', password: 'wrong' }), 401); is(await w.post('/auth/login', { username: 'nobody@example.com', password: 'x' }), 401);
  is(await w.post('/auth/login', { username: { $gt: '' }, password: { $gt: '' } }), 401); is(await w.post('/auth/login', {}), 401);
  is(await w.post('/auth/login', { username: 'c1@example.com', password: 'Green-Tree-77', role: 'admin' }), 403, /Client account/);
  const admin = await w.admin();
  is(await w.post(`/admin/users/${ok.user.id}/disable`, { disabled: true }, admin), 200);
  is(await w.get('/portfolio', ok.token), 401); is(await w.post('/auth/login', { username: 'c1@example.com', password: 'Green-Tree-77' }), 403, /switched off/);
  is(await w.post(`/admin/users/${ok.user.id}/disable`, { disabled: false }, admin), 200);
  is(await w.post('/auth/login', { username: 'c1@example.com', password: 'Green-Tree-77' }), 200);
});
test('the first admin needs the code from the server window, and only one can be made this way', async () => {
  const w = world();
  const me = { name: 'Owner', email: 'o@example.com', mobile: '9000000002', password: 'Owner-Pass-55' };
  is(await w.post('/auth/setup', { ...me, code: 'guess' }), 403); is(await w.post('/auth/setup', me), 403);
  assert.equal((await w.get('/auth/setup')).needed, true);
  const a = is(await w.post('/auth/setup', { ...me, code: 'SETUP123' }), 201); assert.equal(a.user.role, 'admin');
  is(await w.post('/auth/setup', { ...me, email: 'x@example.com', mobile: '9000000003', code: 'SETUP123' }), 403); assert.equal((await w.get('/auth/setup')).needed, false);
  is(await w.post(`/admin/users/${a.user.id}/disable`, { disabled: true }, a.token), 400);
});
test('changing or resetting a password signs out every other device', async () => {
  const mails = [];
  const w = world({ mail: async (m) => mails.push(m) });
  const t = await w.client(1);
  is(await w.post('/auth/password', { current: 'bad', password: 'Other-Tree-88' }, t), 400);
  const next = is(await w.post('/auth/password', { current: 'Green-Tree-77', password: 'Other-Tree-88' }, t), 200);
  is(await w.get('/portfolio', t), 401); is(await w.get('/portfolio', next.token), 200);
  assert.equal((await w.get('/auth/me', t)).user, null); assert.ok((await w.get('/auth/me', next.token)).user.id);
  const [known, unknown] = [await w.post('/auth/forgot', { username: 'c1@example.com' }), await w.post('/auth/forgot', { username: 'zz@example.com' })];
  assert.equal(known.message, unknown.message); assert.equal(mails.length, 1); // same answer for both
  const token = /token=([a-f0-9]+)/.exec(mails[0].text)[1];
  assert.ok(!w.saved().includes(token), 'the link itself is not stored');
  is(await w.post('/auth/reset', { token, password: 'weak' }), 400); is(await w.post('/auth/reset', { token, password: 'Third-Tree-99' }), 200);
  is(await w.post('/auth/reset', { token, password: 'Fourth-Tree-11' }), 400, /expired/); is(await w.get('/portfolio', next.token), 401); assert.equal((await w.get('/auth/me', next.token)).user, null);
  await w.post('/auth/forgot', { username: 'c1@example.com' }); w.goto('2026-12-29T07:30:00Z');
  is(await w.post('/auth/reset', { token: /token=([a-f0-9]+)/.exec(mails[1].text)[1], password: 'Fifth-Tree-12' }), 400, /expired/);
});

// ── Investing ──
test('profile: every mistake is reported at its own field, and secrets stay hidden', async () => {
  const w = world();
  const t = await w.client(1);
  is(await w.post('/orders', { type: 'LUMPSUM', schemeCode: '100', amount: 1000, accept: true }, t), 400, /profile/);
  const bad = is(await w.post('/investor', { ...PROFILE, dob: '2015-01-01', ifsc: 'X', bankAccount: '12', nomineeName: '', fatca: false }, t), 400);
  assert.deepEqual(Object.keys(bad.fields).sort(), ['bankAccount', 'dob', 'fatca', 'ifsc', 'nomineeName']);
  const r = is(await w.post('/investor', PROFILE, t), 200);
  assert.ok(!JSON.stringify(r).includes('123456789012')); assert.equal(r.investor.bankAccountMasked.slice(-4), '9012');
  is(await w.post('/investor', { ...PROFILE, bankAccount: '', city: 'Indore' }, t), 200);                 // blank keeps the saved account
  assert.equal(w.db.all('investors')[0].bankAccount, '123456789012'); assert.equal(w.db.all('investors').length, 1);
  is(await w.post('/investor', { ...PROFILE, bankAccount: '', ifsc: 'HDFC0001234' }, t), 400, /account number/i); // new bank needs its number
  is(await w.post('/investor', { ...PROFILE, pan: 'ZZZPZ9999Z' }, t), 200); assert.equal(w.db.all('investors')[0].pan, 'ABCPE1001F');
  is(await w.post('/investor', { ...PROFILE, taxStatus: 'NRI', accountType: 'NRE' }, t), 400);
  is(await w.post('/investor', { ...PROFILE, taxStatus: 'NRI', accountType: 'NRE', country: 'UAE', taxId: '784123', pincode: '00000' }, t), 200);
  is(await w.post('/investor', PROFILE, t), 200); assert.equal(w.db.all('investors')[0].taxId, '');
});
test('lumpsum: price, units and stamp duty come from the server, never from the browser', async () => {
  const w = world();
  const t = await w.investor(1);
  const buy = (x) => w.post('/orders', { type: 'LUMPSUM', schemeCode: '100', amount: 10000, accept: true, ...x }, t);
  is(await buy({ schemeCode: '999' }), 400, /cannot be bought/); is(await buy({ amount: 499 }), 400, /₹500/); is(await buy({ amount: 1000.5 }), 400, /whole/);
  for (const amount of [-5, 0, 'abc', null, '1e9', Infinity, [10000], 10000001]) is(await buy({ amount }), 400);
  is(await buy({ accept: 'yes' }), 400); is(await buy({ type: 'GIFT' }), 400);
  const { order } = is(await buy({ nav: 1, units: 99999, schemeName: 'Fake', status: 'ALLOTTED' }), 201);
  assert.equal(order.status, 'PAYMENT_PENDING'); assert.equal(order.schemeName, 'Alpha Flexi Cap Fund'); assert.equal(order.arn, 'ARN-361392');
  const paid = is(await w.post(`/orders/${order.id}/pay`, { outcome: 'success' }, t), 200).order;
  assert.equal(paid.status, 'ALLOTTED'); assert.equal(paid.units, 199.99); // (10,000 − ₹0.50 stamp duty) ÷ 50
  is(await w.post(`/orders/${order.id}/pay`, { outcome: 'success' }, t), 200); is(await w.post(`/orders/${order.id}/cancel`, {}, t), 400);
  const p = is(await w.get('/portfolio', t), 200);
  assert.deepEqual([p.holdings.length, p.totals.invested, p.totals.value], [1, 10000, 9999.5]); assert.equal(p.totals.xirr, null);
});
test('the same request sent twice makes one order, and nobody sees another client’s order', async () => {
  const w = world();
  const [a, b] = [await w.investor(1), await w.investor(2)];
  const body = { type: 'LUMPSUM', schemeCode: '100', amount: 5000, accept: true, requestId: 'r-1' };
  const [x, y] = await Promise.all([w.post('/orders', body, a), w.post('/orders', body, a)]);
  assert.equal(x.order.id, y.order.id); assert.equal(w.db.all('orders').length, 1);
  for (const [m, p] of [['get', `/orders/${x.order.id}`], ['post', `/orders/${x.order.id}/pay`], ['post', `/orders/${x.order.id}/cancel`]]) is(await (m === 'get' ? w.get(p, b) : w.post(p, { outcome: 'success' }, b)), 404);
  assert.notEqual((await w.post('/orders', body, b)).order.id, x.order.id);
});
test('unpaid orders lapse after a day and failed payments buy nothing', async () => {
  const w = world();
  const t = await w.investor(1);
  const make = async () => (await w.post('/orders', { type: 'LUMPSUM', schemeCode: '100', amount: 5000, accept: true }, t)).order.id;
  const [a, b, c] = [await make(), await make(), await make()];
  assert.equal((await w.post(`/orders/${a}/pay`, { outcome: 'failure' }, t)).order.status, 'PAYMENT_FAILED');
  assert.equal((await w.post(`/orders/${b}/cancel`, {}, t)).order.status, 'CANCELLED');
  w.goto('2026-12-30T07:00:00Z');
  assert.equal((await w.post(`/orders/${c}/pay`, { outcome: 'success' }, t)).order.status, 'EXPIRED');
  assert.equal((await w.get('/portfolio', t)).holdings.length, 0);
});
test('SIP: mandate limit is shared by all SIPs, dates are right, each date is booked once', async () => {
  const w = world();
  const t = await w.investor(1);
  const sip = (x) => w.post('/orders', { type: 'SIP', schemeCode: '100', amount: 3000, sipDay: 10, accept: true, ...x }, t);
  assert.equal(is(await sip(), 400, /auto-debit/).needMandate, true);
  is(await w.post('/investor/mandates', { maxAmount: 5000, exchange: 'BSE' }, t), 201);
  const { sip: s } = is(await sip({ instalments: 6 }), 201);
  assert.equal(s.startDate, '2027-01-10');
  is(await sip(), 400, /limit/); is(await sip({ amount: 2000 }), 201); // 3,000 + 2,000 = 5,000
  for (const sipDay of [0, 29, 31, 'x', 1.5]) is(await sip({ amount: 100, sipDay }), 400);
  is(await sip({ amount: 100, instalments: 3 }), 400);
  w.goto('2027-03-15T06:00:00Z');
  await w.get('/portfolio', t); assert.equal(w.db.all('orders', (o) => o.sipId === s.id).length, 0); // NAVs not out yet: wait, do not guess
  w.setNav('100', 55, '2027-03-12');
  await Promise.all([w.get('/portfolio', t), w.get('/portfolio', t), w.engine.runDueSips()]);
  const list = w.db.all('orders', (o) => o.sipId === s.id);
  assert.deepEqual(list.map((o) => o.due), ['2027-01-10', '2027-02-10', '2027-03-10']);
  w.setNav('100', 60, '2028-01-14'); w.goto('2028-01-15T06:00:00Z'); await w.engine.runDueSips();
  assert.equal(w.db.all('orders', (o) => o.sipId === s.id).length, 6); assert.equal(w.db.find('sips', (x) => x.id === s.id).status, 'COMPLETED');
});
test('SIP: pause skips dates, resume continues, cancel stops for good', async () => {
  const w = world();
  const t = await w.investor(1);
  const m = (await w.post('/investor/mandates', { maxAmount: 5000 }, t)).mandate;
  const { sip: s } = await w.post('/orders', { type: 'SIP', schemeCode: '100', amount: 1000, sipDay: 10, accept: true }, t);
  is(await w.post(`/investor/mandates/${m.id}/cancel`, {}, t), 400, /Stop the SIPs/);
  is(await w.post(`/sips/${s.id}/pause`, {}, t), 200); is(await w.post(`/sips/${s.id}/pause`, {}, t), 400); is(await w.post(`/sips/${s.id}/try-instalment`, {}, t), 400, /paused/);
  w.setNav('100', 50, '2027-04-01'); w.goto('2027-04-02T06:00:00Z');
  const r = is(await w.post(`/sips/${s.id}/resume`, {}, t), 200).sip; assert.equal(r.nextDate, '2027-04-10');
  await w.engine.runDueSips(); assert.equal(w.db.all('orders').length, 0); // missed months are not collected
  is(await w.post(`/sips/${s.id}/cancel`, {}, t), 200); is(await w.post(`/sips/${s.id}/resume`, {}, t), 400); is(await w.post(`/investor/mandates/${m.id}/cancel`, {}, t), 200);
  is(await w.post('/orders', { type: 'SIP', schemeCode: '100', amount: 1000, sipDay: 10, accept: true }, t), 400, /auto-debit/);
});
test('redeeming: never more than you hold, even with two requests at once', async () => {
  const w = world();
  const t = await w.investor(1);
  await w.buy(t, '100', 10000);
  const sell = (x) => w.post('/redeem', { schemeCode: '100', accept: true, ...x }, t);
  is(await sell({ units: 500 }), 400, /up to 199.99/); is(await sell({ amount: 50 }), 400); is(await sell({ units: -1 }), 400); is(await sell({ units: 'x' }), 400); is(await sell({}), 400);
  is(await sell({ schemeCode: '300', all: true }), 400, /do not hold/); is(await sell({ all: true, accept: false }), 400);
  const both = await Promise.all([sell({ units: 150 }), sell({ units: 150 })]);
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 400]);
  assert.equal(is(await sell({ all: true }), 201).order.units, 49.99);
  const p = await w.get('/portfolio', t); assert.equal(p.holdings.length, 0); assert.equal(p.sales.length, 2); assert.equal(p.totals.value, 0);
});
test('ELSS cannot be sold for three years, then only the old units', async () => {
  const w = world();
  const t = await w.investor(1);
  await w.buy(t, '200', 10000);
  is(await w.post('/redeem', { schemeCode: '200', all: true, accept: true }, t), 400, /2029-12-28/);
  w.setNav('200', 150, '2028-12-28'); w.goto('2028-12-29T06:00:00Z'); await w.buy(t, '200', 15000);
  w.setNav('200', 160, '2029-12-28'); w.goto('2029-12-29T06:00:00Z');
  assert.equal(is(await w.post('/redeem', { schemeCode: '200', all: true, accept: true }, t), 201).order.units, 99.995);
  is(await w.post('/redeem', { schemeCode: '200', all: true, accept: true }, t), 400, /2031-12-28/);
});
test('live mode: no practice payments, and a failed exchange call never looks like success', async () => {
  const down = async () => { throw Object.assign(new Error('Online transactions are not switched on yet.'), { status: 503 }); };
  const w = world({ mode: 'live', exchange: { placeLumpsum: down, registerSip: down } });
  const t = await w.investor(1);
  is(await w.post('/orders', { type: 'LUMPSUM', schemeCode: '100', amount: 5000, accept: true, requestId: 'a' }, t), 503);
  const o = w.db.all('orders')[0]; assert.equal(o.status, 'FAILED');
  is(await w.post(`/orders/${o.id}/pay`, { outcome: 'success' }, t), 404); assert.equal((await w.get('/portfolio', t)).holdings.length, 0);
});

// ── Funds, content, admin ──
test('fund lists, categories, top funds and one fund', async () => {
  const w = world();
  assert.deepEqual((await w.get('/funds?sort=r5')).funds.map((f) => f.code), ['200', '100', '500', '300', '400']); // no figure = last
  assert.equal((await w.get('/funds?sort=r5&dir=asc')).funds.at(-1).code, '400');
  assert.equal((await w.get('/funds?category=elss')).total, 1); assert.equal((await w.get('/funds?q=delta smal')).funds[0].code, '400');
  const p = await w.get('/funds?size=2&page=99'); assert.deepEqual([p.page, p.pages, p.funds.length], [3, 3, 1]); is(await w.get('/funds?page=-1&size=abc&sort=__proto__&category=constructor'), 200);
  assert.equal((await w.get('/funds/home')).tabs.length, 5); assert.equal((await w.get('/funds/top?list=fd-alternatives')).funds[0].code, '500'); is(await w.get('/funds/top?list=__proto__'), 200);
  const f = is(await w.get('/funds/100'), 200); assert.equal(f.cutOff.time, '3:00 PM'); assert.match(f.commission.first, /1\.25%/); assert.equal((await w.get('/funds/300')).cutOff.time, '1:30 PM');
  is(await w.get('/funds/12345'), 404); is(await w.get('/nothing'), 404); is(await w.call('DELETE', '/funds/100'), 405);
});
test('articles: visitors see them, only the admin changes them, addresses stay free of clashes', async () => {
  const w = world();
  const [t, a] = [await w.client(1), await w.admin()];
  const c = await w.get('/content'); assert.equal(c.posts.length, 5); assert.ok(!('body' in c.posts[0])); assert.equal(c.team.length, 0);
  is(await w.get('/posts/how-mutual-funds-support-goal-based-investing'), 200); is(await w.get('/posts/none'), 404);
  const post = { title: 'Services', body: 'Hello', category: 'General' };
  is(await w.post('/admin/content/posts', post, t), 403); is(await w.post('/admin/content/posts', post), 401); is(await w.post('/admin/content/constructor', post, a), 404);
  const made = is(await w.post('/admin/content/posts', post, a), 201).item; assert.equal(made.slug, 'services-2'); // "/services" is a page
  is(await w.post(`/admin/content/posts/${made.id}`, { ...post, title: 'New name' }, a), 200); assert.equal((await w.get('/posts/services-2')).post.title, 'New name');
  is(await w.post('/admin/content/posts', { ...post, title: 'Future', date: '2099-01-01' }, a), 201); is(await w.get('/posts/future'), 404);
  is(await w.post(`/admin/content/posts/${made.id}/delete`, {}, a), 200); is(await w.get('/posts/services-2'), 404);
  is(await w.post('/admin/content/testimonials', { name: 'A', text: 'B' }, a), 400, /real client/); is(await w.post('/admin/content/gallery', { title: 'x', image: 'javascript:alert(1)' }, a), 400);
  assert.equal(is(await w.post('/admin/content/videos', { title: 'V', youtube: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5' }, a), 201).item.youtube, 'dQw4w9WgXcQ');
});
test('website settings are checked before they are saved', async () => {
  const w = world();
  const a = await w.admin();
  const { site } = await w.get('/content');
  assert.ok(!('app' in site) || site.app); assert.equal(site.arns[0].arn, 'ARN-361392');
  is(await w.post('/admin/settings', { ...site, name: 'Alpha Wealth Managers' }, a), 400, /AMFI/); is(await w.post('/admin/settings', { ...site, name: 'Alpha Advisors' }, a), 400, /AMFI/); is(await w.post('/admin/settings', { ...site, arns: [] }, a), 400);
  is(await w.post('/admin/settings', { ...site, arns: [{ arn: '12', holder: 'X', from: '2027-01-01', till: '2026-01-01' }] }, a), 400);
  is(await w.post('/admin/settings', { ...site, arns: [...site.arns, { arn: 'arn 98765', holder: 'Father', from: '2025-01-01', till: '2028-01-01' }], social: { ...site.social, x: 'http://bad' } }, a), 200);
  const next = (await w.get('/content')).site; assert.equal(next.arns[1].arn, 'ARN-98765'); assert.equal(next.social.x, '');
});
test('enquiries need the picture code; spam boxes and staff limits work', async () => {
  const w = world();
  const good = { name: 'Asha', phone: '9876543210', message: 'Hi' };
  is(await w.post('/enquiries', good), 400, /picture code/); is(await w.post('/enquiries', { ...good, phone: '123' }), 400, /mobile/);
  is(await w.post('/enquiries', { ...good, website: 'http://spam' }), 200); assert.equal(w.db.all('enquiries').length, 0);
  w.engine.ctx.captcha.verify = async () => true;
  const e = is(await w.post('/enquiries', { ...good, email: 'bad' }), 400); assert.match(e.error, /email/);
  assert.match(is(await w.post('/enquiries', good), 201).ref, /^AMP261229\d{4}$/);
  // An RM sees only the clients given to them.
  const a = await w.admin();
  const [c1] = [await w.investor(1), await w.investor(2)]; await w.buy(c1, '100', 10000);
  is(await w.post('/admin/staff', { name: 'Ravi', email: 'rm@example.com', mobile: '9000000009', password: 'Staff-Pass-66', role: 'rm' }, a), 201);
  is(await w.post('/admin/staff', { name: 'Bad', email: 'z@example.com', mobile: '9000000008', password: 'Staff-Pass-66', role: 'client' }, a), 400);
  const rm = is(await w.post('/auth/login', { username: 'rm@example.com', password: 'Staff-Pass-66', role: 'rm' }), 200);
  let s = is(await w.get('/admin/summary', rm.token), 200); assert.deepEqual([s.clients.length, s.orders.length, s.enquiries.length, s.events.length], [0, 0, 0, 0]);
  const all = is(await w.get('/admin/summary', a), 200); assert.equal(all.clients.length, 2); assert.equal(all.totals.aum, 9999.5); assert.ok(!JSON.stringify(all).includes('ABCPE1001F'));
  const id = all.clients.find((c) => c.email === 'c1@example.com').id;
  is(await w.get(`/admin/clients/${id}`, rm.token), 404); is(await w.post(`/admin/users/${id}/manager`, { managerId: rm.user.id }, a), 200);
  s = await w.get('/admin/summary', rm.token); assert.deepEqual([s.clients.length, s.orders.length], [1, 1]); is(await w.get(`/admin/clients/${id}`, rm.token), 200);
  for (const [m, p] of [['GET', '/admin/staff'], ['POST', '/admin/settings'], ['GET', '/admin/content'], ['POST', '/admin/content/posts'], ['POST', `/admin/users/${id}/reset-link`], ['POST', `/admin/users/${id}/disable`], ['POST', `/admin/users/${id}/manager`]]) is(await w.call(m, p, {}, rm.token), 403);
  is(await w.post(`/admin/enquiries/${all.enquiries[0].id}`, { status: 'CLOSED' }, rm.token), 404); is(await w.post(`/admin/enquiries/${all.enquiries[0].id}`, { status: 'CLOSED' }, a), 200); is(await w.post(`/admin/enquiries/${all.enquiries[0].id}`, { status: 'x' }, a), 400);
});
test('staff cannot place orders and every protected address refuses strangers', async () => {
  const w = world();
  const a = await w.admin();
  for (const p of ['/investor', '/investor/mandates', '/orders', '/redeem', '/sips/x/cancel', '/orders/x/pay']) { is(await w.post(p, {}, a), 403); is(await w.post(p, {}), 401); is(await w.post(p, {}, 'forged'), 401); }
  is(await w.get('/portfolio', a), 403); is(await w.get('/admin/summary'), 401);
});
