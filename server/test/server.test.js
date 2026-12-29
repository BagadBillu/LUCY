import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-test-'));
Object.assign(process.env, { DATA_DIR: dir, OFFLINE: '1', JWT_SECRET: 'change-me', SITE_URL: 'https://example.test', EXCHANGE_MODE: 'mock', SMTP_URL: '', TRUST_PROXY: '0' });
const dist = path.join(dir, 'dist');
fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><html><head><title>x</title><meta name="description" content="y" /></head><body><div id="root"></div></body></html>');
fs.writeFileSync(path.join(dist, 'assets/a.js'), 'ok');

const { config } = await import('../src/config.js');
const { createServer } = await import('../src/app.js');
const { openDb } = await import('../src/db.js');
const { default: jwt } = await import('jsonwebtoken');

let base; let server; let site;
before(async () => { site = createServer({ log: () => {}, dist }); await new Promise((r) => { server = site.app.listen(0, '127.0.0.1', r); }); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

const call = async (method, url, body, { cookie, headers = {}, raw } = {}) => {
  const res = await fetch(base + url, { method, redirect: 'manual', headers: { ...(body !== undefined && !raw ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)) });
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch { /* page */ }
  return { status: res.status, headers: res.headers, text, json, cookie: res.headers.get('set-cookie') };
};
const post = (url, body, o) => call('POST', url, body, o);
const jar = (r) => r.cookie.split(';')[0];
const person = (n) => ({ name: 'Asha Verma', email: `p${n}@example.com`, mobile: `98765000${String(n).padStart(2, '0')}`, pan: `ABCPE${2000 + n}F`, password: 'Green-Tree-77', terms: true });

test('sign-in cookie: hidden from scripts, not in the reply, gone after sign-out', async () => {
  const r = await post('/api/auth/register', person(1));
  assert.equal(r.status, 201); assert.ok(!r.text.includes('token'));
  assert.match(r.cookie, /HttpOnly/); assert.match(r.cookie, /SameSite=Lax/); assert.match(r.cookie, /Path=\/api/);
  assert.equal((await call('GET', '/api/auth/me', undefined, { cookie: jar(r) })).json.user.email, 'p1@example.com');
  assert.equal((await call('GET', '/api/auth/me')).json.user, null);
  assert.match((await post('/api/auth/logout', {}, { cookie: jar(r) })).cookie, /amp_session=;/);
});
test('the old shipped password key no longer works and a strong one is kept', async () => {
  assert.ok(config.secret.length >= 64); assert.equal(fs.readFileSync(path.join(dir, 'secret.key'), 'utf8'), config.secret);
  const user = site.db.all('users')[0];
  for (const key of ['change-me', '']) {
    const forged = key ? jwt.sign({ sub: user.id, v: 0 }, key) : `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub: user.id, v: 0 })).toString('base64url')}.`;
    assert.equal((await call('GET', '/api/auth/me', undefined, { cookie: `amp_session=${forged}` })).json.user, null);
    assert.equal((await call('GET', '/api/portfolio', undefined, { cookie: `amp_session=${forged}` })).status, 401);
  }
});
test('other websites cannot send requests in a visitor’s name', async () => {
  const cookie = jar(await post('/api/auth/login', { username: 'p1@example.com', password: 'Green-Tree-77' }));
  const body = { current: 'x', password: 'y' };
  assert.equal((await post('/api/auth/password', body, { cookie, headers: { Origin: 'https://evil.test' } })).status, 403);
  assert.equal((await post('/api/auth/password', body, { cookie, headers: { Origin: 'null' } })).status, 403);
  assert.equal((await post('/api/auth/password', body, { cookie, headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
  assert.equal((await post('/api/auth/password', body, { cookie, headers: { Origin: base } })).status, 400); // reaches our own check
});
test('broken or huge requests get a clear answer and never stop the server', async () => {
  assert.equal((await post('/api/auth/login', undefined, { raw: '{bad', headers: { 'Content-Type': 'application/json' } })).status, 400);
  assert.equal((await post('/api/auth/login', { username: 'x'.repeat(200000) })).status, 413);
  assert.equal((await post('/api/auth/login', { password: 12345678 })).status, 401);
  assert.equal((await call('GET', '/api/funds?q[]=a&q[]=b&page[x]=1')).status, 200);
  assert.equal((await call('GET', '/api/funds/%E0%A4%A')).status, 404);
  assert.equal((await call('GET', '/api/nothing')).status, 404);
  assert.equal((await call('GET', '/api/meta')).status, 200);
});
test('typing mistakes on the sign-up form do not lock anybody out', async () => {
  for (let i = 0; i < 20; i++) assert.equal((await post('/api/auth/register', { ...person(2), pan: 'WRONG' })).status, 400);
  assert.equal((await post('/api/auth/register', person(2))).status, 201);
});
test('password guessing is stopped, also with a changed address or many requests at once', async () => {
  const tries = await Promise.all(Array.from({ length: 15 }, (_, i) => post(i % 2 ? '/api/auth/login' : '/api/auth/login/', { username: 'P2@example.com ', password: `guess-${i}` })));
  const wrong = tries.filter((r) => r.status === 401).length;
  assert.ok(wrong <= 6, `${wrong} guesses were allowed`); assert.ok(tries.some((r) => r.status === 429));
  const locked = await post('/api/auth/login', { username: 'p2@example.com', password: 'Green-Tree-77' });
  assert.equal(locked.status, 429); assert.ok(locked.headers.get('retry-after'));
  assert.equal((await post('/api/auth/login', { username: 'p1@example.com', password: 'Green-Tree-77' })).status, 200); // others are not affected
});
test('a visitor cannot fake their address to get past the limits', async () => {
  const r = await post('/api/auth/login', { username: 'p2@example.com', password: 'x' }, { headers: { 'X-Forwarded-For': '9.9.9.9' } });
  assert.equal(r.status, 429);
});
test('uploads: admins only, real pictures only, safe names', async () => {
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40)]);
  const send = (buf, cookie, type = 'image/png') => post('/api/admin/uploads', undefined, { raw: buf, cookie, headers: { 'Content-Type': type } });
  assert.equal((await send(png)).status, 403);
  const client = jar(await post('/api/auth/login', { username: 'p1@example.com', password: 'Green-Tree-77' })); assert.equal((await send(png, client)).status, 403);
  const admin = jar(await post('/api/auth/setup', { code: config.setupCode, name: 'Owner', email: 'own@example.com', mobile: '9000000001', password: 'Owner-Pass-55' }));
  const ok = await send(png, admin); assert.equal(ok.status, 201); assert.match(ok.json.url, /^\/uploads\/[a-f0-9]{24}\.png$/);
  const got = await call('GET', ok.json.url); assert.equal(got.status, 200); assert.equal(got.headers.get('content-type'), 'image/png');
  for (const bad of ['<svg onload=alert(1)>', '<html><script>1</script></html>', '']) assert.equal((await send(Buffer.from(bad), admin)).status, 400);
  assert.equal((await send(Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024)]), admin)).status, 413);
  for (const p of ['/uploads/../secret.key', '/uploads/%2e%2e/secret.key', '/uploads/..%2fdb.json', '/uploads/none.png']) { const r = await call('GET', p); assert.ok(r.status >= 400, p); assert.ok(!r.text.includes(config.secret)); }
});
test('pages: right titles, 404 for unknown addresses, safe headers', async () => {
  const home = await call('GET', '/');
  assert.equal(home.status, 200); assert.match(home.text, /<title>Alpha Moneyplant – Mutual Fund Distributor in Khandwa<\/title>/); assert.match(home.headers.get('content-security-policy'), /default-src 'self'/); assert.equal(home.headers.get('x-frame-options'), 'DENY'); assert.equal(home.headers.get('x-powered-by'), null);
  assert.match((await call('GET', '/tools/calculators/sip-calculator')).text, /<title>SIP Calculator \| Alpha Moneyplant/); assert.equal((await call('GET', '/trace-lost-folios-mutual-fund-distributor-indore')).status, 200);
  const none = await call('GET', '/not-a-page'); assert.equal(none.status, 404); assert.match(none.text, /noindex/); assert.equal((await call('GET', '/missing.js')).status, 404); assert.equal((await call('GET', '/assets/a.js')).headers.get('cache-control'), 'public, max-age=31536000, immutable');
  const map = await call('GET', '/sitemap.xml'); assert.match(map.text, /https:\/\/example\.test\/bonds</); assert.match(map.text, /trace-lost-folios/); assert.ok(!map.text.includes('/admin'));
  const fund = site.funds.list()[0]; assert.ok((await call('GET', `/mutual-funds/${fund.code}`)).text.includes(fund.name.replace(/&/g, '&amp;'))); assert.equal((await call('GET', '/mutual-funds/1')).status, 404);
});
test('the bundled fund list works before the first download', async () => {
  const r = await call('GET', '/api/funds/home'); assert.equal(r.json.tabs.length, 5); for (const t of r.json.tabs) assert.equal(t.funds.length, 5, t.key);
  assert.ok((await call('GET', '/api/funds')).json.total > 1000);
});
test('a damaged data file is never overwritten, and there is a backup every day', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'db-test-')); let day = Date.parse('2026-01-01T06:00:00Z');
  const db = openDb(d, () => day); db.insert('users', { name: 'A' });
  for (let i = 0; i < 20; i++) { day += 86400000; openDb(d, () => day).insert('users', { name: `B${i}` }); }
  const kept = fs.readdirSync(path.join(d, 'backups')); assert.equal(kept.length, 14);
  assert.equal(JSON.parse(fs.readFileSync(path.join(d, 'backups', kept.at(-1)))).users.length, 20); // the day before the last change
  fs.writeFileSync(path.join(d, 'db.json'), '{"users":[{"na'); assert.throws(() => openDb(d), /damaged/); assert.equal(fs.readFileSync(path.join(d, 'db.json'), 'utf8'), '{"users":[{"na');
  fs.rmSync(d, { recursive: true });
});
