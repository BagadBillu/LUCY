import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lumpRun, sipRun, stpRun, swpRun } from '../performance.js';
import { xirr } from '../portfolio.js';
import { addDays, addMonths, isWeekend } from '../dates.js';
import { world, FUNDS } from './helpers.js';

const near = (a, b, by = 0.01) => assert.ok(Math.abs(a - b) <= by, `${a} is not close to ${b}`);
const real = JSON.parse(fs.readFileSync(new URL('./swp-example.json', import.meta.url), 'utf8')).rows;
const history = real.map(([date, nav]) => ({ date, nav }));
// A made-up fund with a price on every working day.
function steady(from, to, yearly, start = 10) {
  const out = [];
  for (let d = from, i = 0; d <= to; d = addDays(d, 1), i++) if (!isWeekend(d)) out.push({ date: d, nav: start * Math.pow(1 + yearly / 100, i / 365) });
  return out;
}

test('an SWP on real prices gives the same table as the original website, row by row', () => {
  const r = swpRun(history, { amount: 100000, withdraw: 1000, investOn: '2020-10-14', from: '2021-10-14', to: '2026-12-14' });
  assert.equal(r.rows.length, real.length);
  real.forEach(([date, , units, value], i) => { assert.equal(r.rows[i].date, date); near(r.rows[i].units, units, 0.001); near(r.rows[i].value, value, 0.05); });
  assert.equal(r.taken, 63000); assert.equal(r.count, 63); near(r.value, 293540.06, 0.05); assert.equal(r.ranOut, null);
  // The original prints 25.78 because it dates the 14 December value on 29 December.
  near(r.xirr, 25.94);
  near(xirr([{ date: '2020-10-14', amount: -100000 }, ...real.slice(1).map(([date]) => ({ date, amount: 1000 })), { date: '2026-12-29', amount: 293540.06 }]), 25.78);
});
test('SIP and one-time results match the original website on the same prices', () => {
  const h = [...history.slice(1), { date: '2026-12-29', nav: 2204.365 }];
  const s = sipRun(h, { amount: 10000, from: '2021-10-14', to: '2026-12-29' });
  assert.equal(s.instalments, 63); assert.equal(s.invested, 630000); near(s.value, 951648.9, 0.5); near(s.gainPct, 51.06); near(s.xirr, 15.91, 0.03);
  assert.equal(s.end, '2026-12-29'); near(s.rows.at(-1).value, s.value);
  const l = lumpRun(h, { amount: 10000, from: '2021-10-14', to: '2026-12-29' });
  near(l.units, 9.6824, 0.0001); near(l.value, 21343.5); near(l.gainPct, 113.44); near(l.cagr, 15.66);
});
test('a fund growing 10% a year shows 10% in every tool', () => {
  const h = steady('2020-01-01', '2026-01-01', 10);
  near(sipRun(h, { amount: 1000, from: '2020-02-01', to: '2025-12-31' }).xirr, 10, 0.02);
  near(lumpRun(h, { amount: 1000, from: '2020-02-01', to: '2025-12-31' }).cagr, 10, 0.02);
  near(swpRun(h, { amount: 100000, withdraw: 500, investOn: '2020-02-03', from: '2020-03-03', to: '2025-12-31' }).xirr, 10, 0.02);
  const t = stpRun(h, h, { amount: 100000, transfer: 5000, investOn: '2020-02-03', from: '2020-03-03', to: '2025-12-31' });
  near(t.source.xirr, 10, 0.02); near(t.target.xirr, 10, 0.02);
  near(t.value, lumpRun(h, { amount: 100000, from: '2020-02-03', to: '2025-12-31' }).value, 1); // moving between equal funds changes nothing
});
test('withdrawals stop when the money is used up, and nothing goes below zero', () => {
  const h = steady('2020-01-01', '2024-01-01', 0);
  const r = swpRun(h, { amount: 10500, withdraw: 1000, investOn: '2020-01-01', from: '2020-02-03', to: '2023-12-29' });
  assert.equal(r.count, 11); near(r.taken, 10500); assert.equal(r.value, 0); assert.equal(r.ranOut, '2020-12-03'); near(r.xirr, 0, 0.001);
  assert.ok(r.rows.every((x) => x.units >= 0 && x.value >= 0));
  const t = stpRun(h, h, { amount: 10500, transfer: 1000, investOn: '2020-01-01', from: '2020-02-03', to: '2023-12-29' });
  near(t.target.invested, 10500); near(t.value, 10500); assert.equal(t.source.ranOut, '2020-12-03');
});
test('holidays, short periods and missing prices are handled', () => {
  const h = steady('2025-01-01', '2025-06-30', 8);
  const s = sipRun(h, { amount: 1000, from: '2025-02-01', to: '2025-06-30' }); // 1 Feb 2025 is a Saturday
  assert.equal(s.start, '2025-02-03'); assert.equal(s.instalments, 5); assert.equal(s.xirr, null); // no yearly rate on a few months
  assert.equal(lumpRun(h, { amount: 1000, from: '2025-06-30', to: '2025-06-30' }), null);
  assert.equal(sipRun([], { amount: 1000, from: '2025-02-01', to: '2025-06-30' }), null);
  const end = sipRun(h, { amount: 1000, from: '2025-01-31', to: '2025-06-30' });
  assert.deepEqual(end.rows.slice(0, 3).map((r) => r.date), ['2025-01-31', '2025-02-28', '2025-03-31']); // month ends do not drift
  assert.equal(addMonths('2025-01-31', 1), '2025-02-28');
});
test('the performance addresses check every answer and explain what is wrong', async () => {
  const w = world();
  w.engine.ctx.funds.history = async (c) => (c === '300' ? [] : steady(c === '400' ? '2025-06-02' : '2015-01-01', '2026-12-28', c === '500' ? 7 : 12));
  const names = await w.get('/funds/names');
  assert.equal(names.status, 200); assert.equal(names.funds.length, FUNDS.length); assert.equal(names.houses[names.funds[0][2]], 'Alpha');
  const base = '/performance/sip?code=100&amount=1000&from=2021-01-05&to=2026-12-28';
  const good = await w.get(base); assert.equal(good.status, 200); near(good.xirr, 12, 0.05); assert.equal(good.fund.name, 'Alpha Flexi Cap Fund');
  for (const [bad, why] of [['code=999', /choose a scheme/], ['amount=50', /between/], ['amount=abc', /between/], ['amount=1e4x', /between/], ['from=2021-13-05', /start date/], ['from=2026-12-28', /after the start/], ['to=2027-01-05', /future/], ['asOn=2026-01-01', /valuation date/], ['code=300', /could not be loaded/], ['code=400', /start on 02 Jun 2025/]]) {
    const key = bad.split('=')[0]; const url = new URLSearchParams(base.split('?')[1]); url.set(key, bad.slice(key.length + 1));
    const r = await w.get(`/performance/sip?${url}`); assert.ok([400, 503].includes(r.status), bad); assert.match(r.error, why, bad);
  }
  assert.equal((await w.get('/performance/sip?code=400&amount=1000&from=2021-01-05&to=2026-12-28')).earliest, '2025-06-02');
  const two = '&amount=100000&monthly=2000&investOn=2020-01-06&from=2020-02-06&to=2026-12-28';
  assert.equal((await w.get(`/performance/swp?code=100${two}`)).status, 200);
  assert.match((await w.get(`/performance/stp?code=100&other=100${two}`)).error, /two different/);
  assert.match((await w.get(`/performance/stp?code=100&other=500${two}`)).error, /same fund house/);
  assert.match((await w.get(`/performance/swp?code=100${two.replace('investOn=2020-01-06', 'investOn=2020-03-06')}`)).error, /must not be after/);
  const s = await w.get('/performance/scheme?code=100&amount=5000&from=2021-01-05&to=2026-12-28&sensex=1');
  assert.equal(s.status, 200); assert.equal(s.compare, null);  // no Sensex fund in this small list
  assert.match((await w.get('/performance/scheme?code=500&amount=5000&from=2021-01-05&to=2026-12-28&sensex=1')).error, /only be compared with equity/);
});
test('the months before the first withdrawal are there for the chart, but not in the table', () => {
  const h = steady('2020-01-01', '2024-01-01', 6);
  const r = swpRun(h, { amount: 100000, withdraw: 1000, investOn: '2020-01-01', from: '2021-01-01', to: '2023-12-29' });
  assert.equal(r.before.length, 11); assert.ok(r.before.every((x, i, all) => x.date > r.rows[0].date && x.date < r.rows[1].date && (!i || x.date > all[i - 1].date)));
  near(r.before[5].value, 100000 / h[0].nav * r.before[5].nav);
  assert.equal(swpRun(h, { amount: 1000, withdraw: 100, investOn: '2020-01-01', from: '2020-01-01', to: '2020-06-30' }).before.length, 0);
  const l = lumpRun(h, { amount: 1000, from: '2020-01-31', to: '2020-05-15' });
  assert.deepEqual(l.rows.map((x) => x.date), ['2020-01-31', '2020-02-28', '2020-03-31', '2020-04-30', '2020-05-15']);
});
