import test from 'node:test';
import assert from 'node:assert/strict';
import * as v from '../validate.js';
import { parseNavAll, parseSchemeMaster, buildFundList, trailingReturn, parseNavHistory, mapCategory } from '../amfi.js';
import { buildIndex, searchFunds } from '../search.js';
import { returnOver, trimAtBreak, forChart, withLatest } from '../nav.js';
import { createCaptcha, drawCode } from '../captcha.js';
import { pageFor, sitemapPaths } from '../pages.js';
import { SERVICES } from '../content/services.js';
import { ARTICLES } from '../content/articles.js';

test('form checks accept good values and refuse bad ones', () => {
  assert.equal(v.pan(' abcpe1234f '), 'ABCPE1234F');
  for (const bad of ['ABCCE1234F', 'ABCPE12345', 'ABCPE1234', '', null, 5]) assert.ok(!v.pan(bad), `PAN ${bad}`); // 4th letter C = company
  assert.equal(v.mobile('+91 98765 43210'), '9876543210'); assert.equal(v.mobile('098765 43210'), '9876543210');
  for (const bad of ['1234567890', '98765', '98765432101', '']) assert.ok(!v.mobile(bad), `mobile ${bad}`);
  assert.equal(v.email(' A@B.co '), 'a@b.co');
  for (const bad of ['a@b', 'a b@c.com', '@c.com', '', undefined]) assert.ok(!v.email(bad), `email ${bad}`);
  assert.equal(v.ifsc('sbin0001234'), 'SBIN0001234'); assert.ok(!v.ifsc('SBIN1001234'));
  assert.ok(!v.dob('2026-02-30', '2026-12-29')); assert.ok(!v.dob('2030-01-01', '2026-12-29'));
  for (const weak of ['short1', 'password', '12345678', 'aaaaaaaa', 12345678, null]) assert.ok(v.passwordProblem(weak, { email: 'x@y.com', name: 'X' }), `password ${weak}`);
  assert.equal(v.passwordProblem('Green-Tree-77', { email: 'x@y.com', name: 'Xavier' }), null);
});
test('after sign-in a visitor can only be sent to our own pages', () => {
  assert.equal(v.safeNext('/invest?fund=1'), '/invest?fund=1');
  for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'javascript:alert(1)', '/%09/evil.com', '\t//evil.com', '', null, ['x']]) {
    const to = v.safeNext(bad);
    assert.ok(to === '/dashboard' || new URL(to, 'https://ours.test').host === 'ours.test', `${bad} → ${to}`);
  }
});

const HEAD = 'Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;Scheme Name;Plan;Option;Net Asset Value;Date';
const NAV = `${HEAD}

Open Ended Schemes(Equity Scheme - Mid Cap Fund)

Good Mutual Fund

1;INF1;-;Good Mid Cap Fund;Regular;Growth;52.68;28-Dec-2026
2;INF2;-;Good Mid Cap Fund;Direct;Growth;60.1;28-Dec-2026
3;INF3;INF4;Good Mid Cap Fund;Regular;IDCW;20.1;28-Dec-2026
4;INF5;-;Good Mystery Fund;;;20.1;28-Dec-2026
5;INF6;-;Good Closed Fund;Regular;Growth;11;28-Jan-2024

Open Ended Schemes(Other Scheme - Gold ETF)

Good Mutual Fund

6;INF7;-;Good Gold ETF;Regular;Growth;71;28-Dec-2026
`;
test('only live Regular Growth plans of open-ended funds can be bought', () => {
  const rows = parseNavAll(NAV);
  assert.equal(rows.length, 6);
  const { funds, asOf } = buildFundList(rows, new Map());
  assert.equal(asOf, '2026-12-28');
  assert.deepEqual(funds.map((f) => f.code), ['1']); // not Direct, IDCW, unclear, stale or ETF
  assert.equal(funds[0].cat, 'mid-cap');
  assert.equal(mapCategory('Close Ended Schemes(ELSS)'), null);
});
test('returns use the NAV of the same day, or the last working day before it', () => {
  const h = [{ date: '2023-12-26', nav: 80 }, { date: '2023-12-29', nav: 90 }];
  assert.equal(trailingReturn({ nav: 100, date: '2024-12-28' }, h, 1), 25);       // 28 Dec is a holiday → 26 Dec
  assert.equal(trailingReturn({ nav: 100, date: '2024-12-20' }, h, 1), null);     // the fund did not exist yet
  assert.equal(parseSchemeMaster('').size ?? 0, 0); assert.equal(parseNavHistory('<html>Document moved</html>').prices.size, 0);
});
test('fund search forgives typing mistakes', () => {
  const funds = [['1', 'Quant Small Cap Fund', 'small-cap'], ['2', 'Parag Parikh Flexi Cap Fund', 'flexi-cap'], ['3', 'HDFC Mid Cap Fund', 'mid-cap'], ['4', 'SBI ELSS Tax Saver Fund', 'elss']].map(([code, name, cat]) => ({ code, name, cat, amc: name.split(' ')[0] }));
  const index = buildIndex(funds, (k) => k.replace('-', ' '));
  const first = (q) => searchFunds(index, q, 5)[0]?.code;
  assert.equal(first('quant smal cap'), '1'); assert.equal(first('parag flexi'), '2'); assert.equal(first('hdfc midcap'), '3'); assert.equal(first('tax saver sbi'), '4');
  assert.equal(searchFunds(index, 'zzzz', 5).length, 0);
});
test('price history: returns, split units and chart size', () => {
  const list = Array.from({ length: 800 }, (_, i) => ({ date: new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(0, 10), nav: 10 + i / 100 }));
  const year = returnOver(list, 12);
  const [end, start] = [list.at(-1), list.find((x) => x.date === `${Number(list.at(-1).date.slice(0, 4)) - 1}${list.at(-1).date.slice(4)}`)];
  assert.ok(Math.abs(year - (end.nav / start.nav - 1) * 100) < 1e-9);
  assert.equal(returnOver(list, 60), null);                              // not old enough for 5 years
  assert.ok(forChart(list).length <= 800); assert.deepEqual(forChart([]), []);
  assert.equal(trimAtBreak(list).length, 800);
  assert.equal(trimAtBreak([...list, { date: '2027-01-01', nav: 1.8 }, { date: '2027-01-02', nav: 1.81 }]).length, 2); // unit split
  assert.equal(withLatest(list.slice(0, 5), { nav: 10.2, date: '2027-01-01' }).at(-1).nav, 10.2);
  assert.equal(withLatest(list.slice(0, 5), { nav: 99, date: '2027-01-01' }).length, 5); // ×10 in a day is a data error
});
test('picture code: right answer works once, wrong or late answers fail', async () => {
  const { createHash } = await import('node:crypto');
  let clock = 1e12;
  const digest = async (t) => createHash('sha256').update(t).digest('hex');
  // random() always 0 makes every letter the first one of the alphabet used.
  const c = createCaptcha({ digest, secret: 'x', random: () => 0, now: () => clock });
  const { id, svg } = await c.create();
  assert.ok(svg.startsWith('<svg') && !/text|[A-Z]{5}/.test(svg.replace(/M[\d. -]+/g, '')));
  const answer = drawCode('22222', () => 0) === svg ? '22222' : 'AAAAA';
  assert.equal(await c.verify(id, answer), true); assert.equal(await c.verify(id, answer), false);
  const b = (await c.create()).id; assert.equal(await c.verify(b, 'WRONG'), false); assert.equal(await c.verify(b, answer), false);
  const late = (await c.create()).id; clock += 11 * 60 * 1000; assert.equal(await c.verify(late, answer), false);
  assert.equal(await c.verify('99999999999999.a.b', answer), false); assert.equal(await c.verify(undefined, undefined), false);
});
test('every page of the site has a title and a short description', () => {
  const seen = new Set();
  for (const p of [...sitemapPaths(), ...ARTICLES.map((a) => `/${a.slug}`)]) {
    const m = pageFor(p, { posts: ARTICLES });
    assert.ok(m.found, p); assert.ok(m.title.length > 5 && m.description.length > 20, p); assert.ok(!seen.has(m.title), `same title twice: ${m.title}`); seen.add(m.title);
  }
  for (const p of ['/nope', '/%E0%A4%A', '/__proto__', '/constructor', '/mutual-funds/1']) assert.equal(pageFor(p).found, false, p);
  assert.equal(SERVICES.length, 9);
});
