// Runs every calculator at every corner of its limits: nothing may crash, go negative or
// show numbers that do not add up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CALCULATORS, TOOL_GROUPS } from '../content/calculators.js';
import { TOOLS, fieldsFor, startValues, tidy } from '../tools.js';
import * as calc from '../calc.js';
import { pageFor } from '../pages.js';

const near = (a, b, by = 1) => assert.ok(Math.abs(a - b) <= by, `${a} is not close to ${b}`);
const row = (r, name) => r.rows.find(([l]) => l === name)[1];

test('every calculator in the list has its own page, title and formula', () => {
  assert.equal(CALCULATORS.length, 21);
  assert.equal(new Set(CALCULATORS.map((c) => c.path)).size, 21);
  for (const c of CALCULATORS) {
    assert.ok(TOOL_GROUPS.some((g) => g.key === c.group), c.key);
    const page = pageFor(c.path); assert.ok(page.found, c.path); assert.ok(page.title.includes(c.title), c.path);
    if (c.group !== 'performance' && c.key !== 'tax') assert.ok(TOOLS[c.key], c.key);
  }
});

test('all calculators give sensible results at every corner of their limits', () => {
  let runs = 0;
  for (const [key, tool] of Object.entries(TOOLS)) {
    const corners = tool.fields.reduce((all, f) => all.flatMap((v) => [f.min, f.start, f.max].map((x) => ({ ...v, [f.key]: x }))), [{}]);
    for (const raw of corners) {
      const v = tidy(tool, raw);
      for (const f of fieldsFor(tool, v)) assert.ok(v[f.key] >= f.min && v[f.key] <= f.max, `${key}.${f.key}=${v[f.key]} outside ${f.min}–${f.max}`);
      const r = tool.run(v);
      const say = `${key} ${JSON.stringify(v)}`;
      for (const [label, n] of r.rows) assert.ok(Number.isFinite(n) && n >= -0.01, `${say}: ${label} = ${n}`);
      assert.equal(r.pie.parts.length, 2);
      for (const p of r.pie.parts) assert.ok(Number.isFinite(p.value) && p.value >= -0.01, `${say}: pie ${p.label} = ${p.value}`);
      assert.ok(r.pie.parts[0].value + r.pie.parts[1].value > 0, say);
      assert.ok(r.chart.rows.length >= 1 && r.chart.rows.length <= 100, say);
      for (const c of r.chart.rows) for (const l of r.chart.lines) assert.ok(Number.isFinite(c[l.key]) && c[l.key] >= -0.01, `${say}: ${l.key} = ${c[l.key]}`);
      if (r.says) assert.ok(r.says[0].includes('{}') === (r.says.length === 2), say);
      runs++;
    }
  }
  assert.ok(runs > 4000, `${runs} runs`);
});

test('the pie, the bars and the result box always tell the same story', () => {
  for (const key of ['sip', 'step', 'lumpsum']) {
    const r = TOOLS[key].run(startValues(TOOLS[key]));
    const last = r.chart.rows.at(-1);
    near(r.pie.parts[0].value + r.pie.parts[1].value, r.rows[2][1], 0.01);
    near(last.invested + last.growth, r.rows[2][1], 0.01);
  }
  for (const key of ['marriage', 'education', 'house', 'car', 'vacation']) {
    const v = startValues(TOOLS[key]); const r = TOOLS[key].run(v); const last = r.chart.rows.at(-1);
    near(last.invested + last.growth, r.rows[1][1], 0.01);                               // the plan reaches the future cost
    const years = v.years || v.at - v.age;
    near(calc.sip(row(r, 'Planning Through SIP'), v.rate, years).value, r.rows[1][1], 0.01); // and the SIP calculator agrees
    near(calc.lumpsum(r.rows.find(([l]) => /Lump ?sum/i.test(l))[1], v.rate, years).value, r.rows[1][1], 0.01);
  }
});

test('planning tools agree with the original website where its sums are right', () => {
  const run = (key, v) => TOOLS[key].run(v).rows.map(([, n]) => Math.round(n));
  assert.deepEqual(run('sip', { amount: 500, years: 1, rate: 1 }), [6000, 33, 6033]);
  assert.deepEqual(run('step', { amount: 1000, years: 5, rate: 5, step: 5 }), [66308, 8795, 75102]);
  assert.deepEqual(run('emi', { loan: 100000, years: 5, rate: 7 }), [1980, 100000, 18807, 118807]);
  assert.deepEqual(run('delay', { amount: 5000, years: 10, rate: 7, delay: 6 }), [600000, 870472, 59422, 811050]);
  const [monthly, corpus, sip, once] = run('retirement', { age: 30, retire: 60, life: 85, monthly: 40000, inflation: 7, pre: 14, post: 7 });
  assert.equal(monthly, 304490); near(corpus, 91347000, 100); near(sip, 16438); near(once, 1792870, 2);
  assert.equal(run('crorepati', { target: 50000000, age: 25, at: 45, rate: 12, inflation: 6, savings: 100000 })[0], 160356774);
  assert.deepEqual(run('house', { cost: 10000000, years: 5, rate: 5, inflation: 5 }).filter((_, i) => i !== 2), [10000000, 12762816, 10000000]);
});

test('retirement money and life cover last exactly as long as planned', () => {
  const r = calc.retirementPlan({ age: 35, retireAge: 58, lifeAge: 88, monthlyToday: 30000, inflationPct: 6, preReturnPct: 11, postReturnPct: 8 });
  assert.equal(r.series.length, 30); near(r.series.at(-1).balance, r.series.at(-1).expense, 0.01);
  near(r.series[0].balance, r.corpus, 0.01);
  const l = calc.lifeCover({ loan: 500000, monthlyExpense: 40000, fdPct: 6.5, inflationPct: 6.5, years: 15 });
  near(l.household, 40000 * 12 * 15, 0.01);        // same rate and inflation: simply 15 years of expenses
  near(l.series.at(-1).balance, l.series.at(-1).expense, 0.01);
  assert.ok(calc.lifeCover({ loan: 0, monthlyExpense: 40000, fdPct: 7, inflationPct: 6, years: 15 }).cover < 40000 * 12 * 15); // better FD rate, less cover
});

test('dependent answers are corrected, never left impossible', () => {
  assert.deepEqual(tidy(TOOLS.retirement, { ...startValues(TOOLS.retirement), age: 70, retire: 60, life: 65 }), { ...startValues(TOOLS.retirement), age: 70, retire: 71, life: 72 });
  assert.equal(tidy(TOOLS.delay, { amount: 1, years: 1, rate: 7, delay: 24 }).delay, 11);
  assert.equal(tidy(TOOLS.marriage, { ...startValues(TOOLS.marriage), age: 30, at: 18 }).at, 31);
});
