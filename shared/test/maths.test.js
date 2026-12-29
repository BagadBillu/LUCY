import test from 'node:test';
import assert from 'node:assert/strict';
import * as calc from '../calc.js';
import { taxFor, compareRegimes } from '../tax.js';
import { xirr, buildLots, holdingFor, unitsAvailable, portfolioTotals } from '../portfolio.js';
import { splitPurchase, rupees, compact } from '../money.js';
import * as d from '../dates.js';
import { riskScore, healthScore, RISK_QUESTIONS, HEALTH_QUESTIONS } from '../quiz.js';

const near = (a, b, by = 1) => assert.ok(Math.abs(a - b) <= by, `${a} is not close to ${b}`);

test('calculators match the reference website and hand calculations', () => {
  const s = calc.sip(500, 1, 1);
  assert.equal(s.invested, 6000); near(s.value, 6032.6);
  near(calc.sip(5000, 12, 10).value, 1161695, 2);          // the well-known ₹5,000 / 12% / 10 years example
  near(calc.lumpsum(100000, 10, 10).value, 259374.25);
  near(calc.stepUpSip(1000, 10, 5, 10).invested, 1000 * 12 * (1 + 1.1 + 1.21 + 1.331 + 1.4641), 0.01);
  near(calc.stepUpSip(1000, 10, 5, 0).value, calc.sip(1000, 10, 5).value, 0.01);
  near(calc.emi(100000, 7, 5).emi, 1980, 1);
  near(calc.emi(120000, 0, 1).emi, 10000, 0.001);      // no interest must not divide by zero
  near(calc.sip(1000, 0, 2).value, 24000, 0.001);
});
test('a SIP for a target really reaches the target', () => {
  const need = calc.sipForTarget(10000000, 12, 15, 0);
  near(calc.sip(need.monthly, 12, 15).value, 10000000, 1);
  assert.equal(calc.sipForTarget(100000, 12, 10, 500000).monthly, 0); // savings alone are enough
});
test('withdrawals never go below zero and transfers keep the total', () => {
  const w = calc.swp(100000, 20000, 8, 10);
  assert.ok(w.balance >= 0); assert.ok(w.withdrawn < 20000 * 120);
  const t = calc.stp(120000, 10000, 0, 0, 1);
  near(t.source + t.target, 120000, 0.01);
});
test('income tax 2026-27: every slab edge, rebate, marginal relief and surcharge', () => {
  const total = (r, i, a = 'below60') => Math.round(taxFor(r, i, a).total);
  assert.equal(total('new', 400000), 0); assert.equal(total('new', 1200000), 0);
  assert.equal(total('new', 1210000), 10400);              // only the ₹10,000 above 12 lakh, plus cess
  assert.equal(total('new', 1600000), 124800); assert.equal(total('new', 2400000), 312000);
  assert.equal(total('old', 500000), 0); assert.equal(total('old', 1000000), 117000);
  assert.equal(total('old', 500000, 'superSenior'), 0);
  for (const edge of [5000000, 10000000, 20000000]) {     // relief: ₹1,000 more income never costs over ₹1,040 more
    assert.ok(taxFor('new', edge + 1000, 'below60').total - taxFor('new', edge, 'below60').total <= 1041, `edge ${edge}`);
  }
  const c = compareRegimes({ salary: 1275000, otherIncome: 0, sec80C: 0, sec80D: 0, nps: 0, homeLoanInterest: 0, hra: 0, ageGroup: 'below60' });
  assert.equal(Math.round(c.new.total), 0);                // ₹12.75 lakh salary − ₹75,000 = 12 lakh
});
test('XIRR matches the published spreadsheet example', () => {
  near(xirr([[-10000, '2008-01-01'], [2750, '2008-03-01'], [4250, '2008-10-30'], [3250, '2009-02-15'], [2750, '2009-04-01']].map(([amount, date]) => ({ amount, date }))), 37.3363, 0.001);
  assert.equal(xirr([{ date: '2026-01-01', amount: -5 }]), null);
});
test('units are sold first-in-first-out and cost follows the units', () => {
  const t = [{ id: 'a', type: 'BUY', date: '2024-01-10', units: 100, amount: 1000, nav: 10 }, { id: 'b', type: 'BUY', date: '2025-01-10', units: 100, amount: 2000, nav: 20 }, { id: 'c', type: 'SELL', date: '2026-01-10', units: 150, amount: 4500, nav: 30 }];
  const { lots, sales } = buildLots(t);
  assert.equal(lots.length, 1); assert.equal(lots[0].left, 50);
  assert.deepEqual(sales.map((x) => [x.units, x.cost, x.gain]), [[100, 1000, 2000], [50, 1000, 500]]);
  const h = holdingFor(t, { nav: 40, prevNav: 39, today: '2026-06-01' });
  assert.deepEqual([h.units, h.invested, h.value, h.gain, h.realised, h.dayChange], [50, 1000, 2000, 1000, 2500, 50]);
});
test('ELSS units unlock three years after each purchase', () => {
  const t = [{ type: 'BUY', date: '2023-06-01', units: 10, amount: 1000, nav: 100 }, { type: 'BUY', date: '2025-06-01', units: 5, amount: 600, nav: 120 }];
  assert.deepEqual(unitsAvailable(t, { isElss: true, today: '2026-05-31' }), { total: 15, free: 0, locked: 15, nextUnlock: '2026-06-01' });
  assert.deepEqual(unitsAvailable(t, { isElss: true, today: '2026-06-01' }), { total: 15, free: 10, locked: 5, nextUnlock: '2028-06-01' });
});
test('a fund without a price is left out of the total, not counted as zero', () => {
  const t = [{ type: 'BUY', date: '2026-01-01', units: 10, amount: 1000, nav: 100 }];
  const a = holdingFor(t, { nav: 110, today: '2026-06-01' });
  const b = holdingFor(t, { nav: null, today: '2026-06-01' });
  assert.equal(b.value, null);
  const p = portfolioTotals([a, b], '2026-06-01');
  assert.deepEqual([p.invested, p.value, p.gain, p.unpriced], [1000, 1100, 100, 1]);
});
test('money and dates', () => {
  const s = splitPurchase(100000);
  near(s.net + s.stampDuty, 100000, 0.001); assert.equal(s.stampDuty, 5);
  assert.equal(rupees(1234567), '₹12,34,567'); assert.match(compact(12500000), /1\.25 Cr/);
  assert.equal(d.istToday(Date.parse('2026-12-28T19:00:00Z')), '2026-12-29'); // 00:30 in India is already the next day
  assert.equal(d.addMonths('2026-01-31', 1), '2026-02-28'); assert.equal(d.addMonths('2028-01-31', 1), '2028-02-29');
  assert.equal(d.addYears('2024-02-29', 3), '2027-02-28');
  assert.deepEqual(d.sipDatesDue('2026-01-31', null, '2026-04-30'), ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  assert.equal(d.firstSipDate(5, '2026-12-29', 10), '2027-02-05'); assert.equal(d.firstSipDate(10, '2026-12-29', 10), '2027-01-10');
  assert.equal(d.ageOn('2008-12-29', '2026-12-29'), 18); assert.equal(d.ageOn('2008-12-30', '2026-12-29'), 17);
});
test('risk quiz: the result always agrees with the score', () => {
  const bold = RISK_QUESTIONS.map((x) => (x.reverse ? 4 : 0));
  const careful = RISK_QUESTIONS.map((x) => (x.reverse ? 0 : 4));
  assert.deepEqual([riskScore(bold).score, riskScore(bold).name], [100, 'Aggressive Portfolio']);
  assert.deepEqual([riskScore(careful).score, riskScore(careful).name], [0, 'Conservative Portfolio']);
  const soon = [...bold]; soon[RISK_QUESTIONS.findIndex((x) => x.kind === 'horizon')] = 4;
  assert.equal(riskScore(soon).score, 40); assert.equal(riskScore(soon).limitedByTime, true);   // money needed soon
  for (let i = 0; i < 300; i++) { const r = riskScore(RISK_QUESTIONS.map(() => Math.floor(Math.random() * 5))); assert.ok(r.score <= r.upTo && r.score <= Math.min(r.capacity, r.tolerance)); }
  assert.equal(riskScore([1, 2]), null);
  assert.equal(healthScore(HEALTH_QUESTIONS.map(() => 'yes')).score, 100);
  const none = healthScore(HEALTH_QUESTIONS.map(() => 'no')); assert.equal(none.score, 0); assert.equal(none.gaps.length, HEALTH_QUESTIONS.length);
  assert.equal(HEALTH_QUESTIONS.reduce((s, x) => s + x.weight, 0), 100);
});
test('goal planner: the monthly amount it asks for really reaches the goal', async () => {
  const { planGoal, goalProblems, mixFor } = await import('../goals.js');
  const { GOALS } = await import('../content/home.js');
  const goal = (k) => GOALS.find((g) => g.key === k);
  const edu = planGoal(goal('education'), { costToday: 1000000, years: 12, monthly: 10000 });
  near(edu.target, 1000000 * 1.08 ** 12, 1); assert.equal(edu.rate, 12.42);
  near(calc.sip(edu.needed, edu.rate, 12).value, edu.target, 1);
  const old = planGoal(goal('retirement'), { age: 35, retireAge: 60, monthlyExpense: 30000, monthly: 10000 });
  assert.equal(old.years, 25); near(old.monthlyLater, 30000 * 1.06 ** 25, 1); assert.ok(old.target > old.monthlyLater * 12 * 20 && old.enough === false && old.share < 1);
  assert.equal(planGoal(goal('wealth'), { costToday: 1000000, years: 15, monthly: 50000 }).share, 1);
  assert.deepEqual([mixFor(7).key, mixFor(6).key, mixFor(3).key, mixFor(2).key], ['equity', 'hybrid', 'hybrid', 'debt']);
  assert.ok(goalProblems(goal('retirement'), { age: 60, retireAge: 55 }).retireAge); assert.deepEqual(goalProblems(goal('education'), { years: 12 }), {}); assert.ok(goalProblems(goal('education'), { years: 99 }).years);
  for (const g of GOALS) { const a = Object.fromEntries(g.questions.map((q) => [q.key, q.start])); assert.deepEqual(goalProblems(g, a), {}); const p = planGoal(g, a); assert.ok(p.needed > 0 && p.target > 0 && p.value > 0, g.key); }
});
