// "What would it have done?" – SIP, STP, SWP and one-time investments on real past prices.
import { categoryByKey } from '../amfi.js';
import { isIsoDate, niceDate } from '../dates.js';
import { lumpRun, sipRun, stpRun, swpRun } from '../performance.js';
import { fail, need } from './core.js';

const MAX = 100000000;
const NO_PRICES = 'The past prices of this fund could not be loaded just now. Please try again in a few minutes.';

export function performanceRoutes(ctx, on) {
  const amountOf = (value, name) => {
    const n = Number(value);
    need(typeof value === 'string' && Number.isInteger(n) && n >= 100 && n <= MAX, `Please enter ${name} between ₹100 and ₹10 crore.`);
    return n;
  };
  const dayOf = (value, name) => { need(isIsoDate(value) && value >= '1993-01-01', `Please choose ${name}.`); return value; };
  // Every tool needs dates in the right order and none in the future.
  function datesOf(q, first) {
    const from = dayOf(q.from, 'a start date');
    const to = dayOf(q.to, 'an end date');
    need(to <= ctx.today(), 'The end date cannot be in the future.');
    need(from < to, 'The end date must be after the start date.');
    if (!first) return { from, to };
    const investOn = dayOf(q.investOn, 'an investment date');
    need(investOn <= from, 'The investment date must not be after the start date.');
    return { from, to, investOn };
  }
  const fundOf = (code) => ctx.funds.get(String(code || '')) || fail(400, 'Please choose a scheme from the list.');
  async function pricesOf(fund, since) {
    const list = await ctx.funds.history(fund.code).catch(() => []);
    if (list.length < 2) fail(503, NO_PRICES);
    // A fund is often opened on a holiday, so a few days are allowed.
    if (list[0].date > since) fail(400, `Prices of ${fund.name} start on ${niceDate(list[0].date)}. Please choose that date or a later one.`, { earliest: list[0].date });
    return list;
  }
  const show = (f) => ({ code: f.code, name: f.name, amc: f.amc, cat: f.cat });
  const answer = (result, extra) => ({ ...(result || fail(400, 'There are no prices between these dates. Please choose other dates.')), ...extra });

  // All schemes in one small list for the drop-downs: [code, name, fund house number, category, launch date].
  on('GET', '/funds/names', () => {
    const list = ctx.funds.list();
    const houses = [...new Set(list.map((f) => f.amc))].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
    const at = new Map(houses.map((h, i) => [h, i]));
    return { asOf: ctx.funds.asOf(), houses, funds: list.map((f) => [f.code, f.name, at.get(f.amc), f.cat, f.launch]) };
  });

  on('GET', '/performance/sip', async ({ query: q }) => {
    const fund = fundOf(q.code);
    const amount = amountOf(q.amount, 'a SIP amount');
    const { from, to } = datesOf(q);
    const asOn = q.asOn ? dayOf(q.asOn, 'a valuation date') : to;
    need(asOn >= to && asOn <= ctx.today(), 'The valuation date must be between the end date and today.');
    return answer(sipRun(await pricesOf(fund, from), { amount, from, to, asOn }), { fund: show(fund) });
  });

  on('GET', '/performance/scheme', async ({ query: q }) => {
    const fund = fundOf(q.code);
    const amount = amountOf(q.amount, 'an investment amount');
    const { from, to } = datesOf(q);
    const result = answer(lumpRun(await pricesOf(fund, from), { amount, from, to }), { fund: show(fund) });
    if (q.sensex === '1') {
      // Like with like: the index is shown through the oldest Sensex index fund, whose price
      // includes dividends and costs, and only next to equity funds.
      need(categoryByKey[fund.cat]?.group === 'Equity' || fund.cat === 'index', 'The BSE Sensex is a list of shares, so it can only be compared with equity funds.');
      const index = ctx.funds.list().filter((f) => f.cat === 'index' && /\bsensex\b/i.test(f.name) && !/next|equal/i.test(f.name) && f.launch <= from).sort((a, b) => (a.launch < b.launch ? -1 : 1))[0];
      const prices = index && (await ctx.funds.history(index.code).catch(() => []));
      const other = prices?.length && prices[0].date <= from ? lumpRun(prices, { amount, from, to }) : null;
      result.compare = other ? { name: 'BSE Sensex', through: index.name, value: other.value, gainPct: other.gainPct, cagr: other.cagr, rows: other.rows.map((r) => ({ date: r.date, value: r.value })) } : null;
    }
    return result;
  });

  on('GET', '/performance/swp', async ({ query: q }) => {
    const fund = fundOf(q.code);
    const amount = amountOf(q.amount, 'an initial amount');
    const withdraw = amountOf(q.monthly, 'a withdrawal amount');
    const dates = datesOf(q, true);
    return answer(swpRun(await pricesOf(fund, dates.investOn), { amount, withdraw, ...dates }), { fund: show(fund) });
  });

  on('GET', '/performance/stp', async ({ query: q }) => {
    const [fund, other] = [fundOf(q.code), fundOf(q.other)];
    need(fund.code !== other.code, 'Please choose two different schemes.');
    need(fund.amc === other.amc, 'An STP moves money between two schemes of the same fund house. Please choose both from one fund house.');
    const amount = amountOf(q.amount, 'an initial amount');
    const transfer = amountOf(q.monthly, 'a transfer amount');
    const dates = datesOf(q, true);
    const [a, b] = await Promise.all([pricesOf(fund, dates.investOn), pricesOf(other, dates.from)]);
    return answer(stpRun(a, b, { amount, transfer, ...dates }), { fund: show(fund), other: show(other) });
  });
}
