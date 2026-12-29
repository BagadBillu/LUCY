// What a SIP, a one-time investment, an SWP or an STP would really have done in a fund,
// worked out from the fund's own daily prices. An instalment that falls on a holiday uses
// the next working day. Stamp duty, exit load and tax are not counted.
import { addMonths, daysBetween } from './dates.js';
import { navOnOrAfter, navOnOrBefore } from './nav.js';
import { xirr } from './portfolio.js';

const EPS = 1e-9;
// Yearly rates on less than a year of data mislead, so they are left empty.
const yearly = (flows, from, to) => (daysBetween(from, to) >= 365 ? xirr(flows) : null);

function instalmentDays(history, from, to) {
  const out = [];
  for (let i = 0; i < 1200; i++) {
    const day = addMonths(from, i);
    if (day > to) break;
    const p = navOnOrAfter(history, day);
    if (!p || p.date > to) break;
    if (!out.length || p.date > out[out.length - 1].date) out.push(p);
  }
  return out;
}

// One price a month between two dates (without the two dates themselves).
function monthlyPrices(history, from, to) {
  const out = [];
  for (let i = 1; i < 1200 && addMonths(from, i) < to; i++) {
    const p = navOnOrBefore(history, addMonths(from, i));
    if (p.date > (out[out.length - 1]?.date || from) && p.date < to) out.push(p);
  }
  return out;
}

export function sipRun(history, { amount, from, to, asOn = to }) {
  const days = instalmentDays(history, from, to);
  const end = navOnOrBefore(history, asOn);
  if (!days.length || !end || end.date < days[days.length - 1].date) return null;
  let units = 0;
  const rows = days.map((p, i) => {
    units += amount / p.nav;
    return { date: p.date, nav: p.nav, paid: amount, units, invested: amount * (i + 1), value: units * p.nav };
  });
  const invested = amount * days.length;
  const value = units * end.nav;
  if (end.date > rows[rows.length - 1].date) rows.push({ date: end.date, nav: end.nav, paid: 0, units, invested, value });
  const flows = [...days.map((p) => ({ date: p.date, amount: -amount })), { date: end.date, amount: value }];
  return { amount, instalments: days.length, invested, value, gain: value - invested, gainPct: (value / invested - 1) * 100, xirr: yearly(flows, days[0].date, end.date), nav: end.nav, start: days[0].date, end: end.date, rows };
}

export function lumpRun(history, { amount, from, to }) {
  const first = navOnOrAfter(history, from);
  const end = navOnOrBefore(history, to);
  if (!first || !end || end.date <= first.date) return null;
  const units = amount / first.nav;
  const days = daysBetween(first.date, end.date);
  const growth = end.nav / first.nav;
  // One line a month for the table and the chart, always with the first and the last day.
  const rows = [first, ...monthlyPrices(history, first.date, end.date), end].map((p) => ({ date: p.date, nav: p.nav, value: units * p.nav, invested: amount }));
  return { invested: amount, units, buyNav: first.nav, nav: end.nav, value: units * end.nav, gain: units * end.nav - amount, gainPct: (growth - 1) * 100, cagr: days >= 365 ? (Math.pow(growth, 365 / days) - 1) * 100 : null, start: first.date, end: end.date, rows };
}

// `move` receives what is taken out each month (used by the STP to buy the other fund).
function takeOut(history, { amount, monthly, investOn, from, to, move = () => {} }) {
  const first = navOnOrAfter(history, investOn);
  const end = navOnOrBefore(history, to);
  if (!first || !end || end.date <= first.date) return null;
  const days = instalmentDays(history, from < first.date ? first.date : from, to).filter((p) => p.date > first.date || from <= first.date);
  let units = amount / first.nav;
  let taken = 0;
  let ranOut = null;
  const rows = [{ date: first.date, nav: first.nav, taken: 0, units, total: 0, value: amount }];
  const before = monthlyPrices(history, first.date, days[0]?.date || end.date).map((p) => ({ date: p.date, nav: p.nav, taken: 0, units, total: 0, value: units * p.nav })); // for the chart
  const flows = [{ date: first.date, amount: -amount }];
  for (const p of days) {
    if (units <= EPS) { ranOut ||= p.date; break; }
    const cash = Math.min(monthly, units * p.nav);
    units = Math.max(units - cash / p.nav, 0);
    if (units * p.nav < 0.005) units = 0;
    taken += cash;
    flows.push({ date: p.date, amount: cash });
    move(p, cash);
    rows.push({ date: p.date, nav: p.nav, taken: cash, units, total: taken, value: units * p.nav });
    if (!units) { ranOut = p.date; break; }
  }
  const value = units * end.nav;
  if (end.date > rows[rows.length - 1].date) rows.push({ date: end.date, nav: end.nav, taken: 0, units, total: taken, value });
  if (value > 0) flows.push({ date: end.date, amount: value });
  return { invested: amount, monthly, taken, value, together: taken + value, xirr: yearly(flows, first.date, end.date), ranOut, count: flows.length - 1 - (value > 0), start: first.date, end: end.date, nav: end.nav, rows, before };
}

export const swpRun = (history, { amount, withdraw, investOn, from, to }) => takeOut(history, { amount, monthly: withdraw, investOn, from, to });

export function stpRun(source, target, { amount, transfer, investOn, from, to }) {
  let units = 0;
  let count = 0;
  const flows = [];
  const bought = new Map();
  const src = takeOut(source, { amount, monthly: transfer, investOn, from, to, move: (p, cash) => {
    const buy = navOnOrAfter(target, p.date);
    if (!buy || buy.date > to) return; // no price yet: that transfer is still on its way
    units += cash / buy.nav;
    count += 1;
    flows.push({ date: buy.date, amount: -cash });
    bought.set(p.date, units);
  } });
  const end = navOnOrBefore(target, to);
  if (!src || !end) return null;
  const invested = -flows.reduce((s, f) => s + f.amount, 0);
  const value = units * end.nav;
  const all = [...flows, { date: end.date, amount: value }];
  let have = 0;
  const rows = src.rows.map((r) => {
    have = bought.get(r.date) ?? have;
    const p = navOnOrBefore(target, r.date);
    const other = p ? have * p.nav : 0;
    return { date: r.date, moved: r.taken, source: r.value, target: other, value: r.value + other };
  });
  return {
    source: src,
    target: { count, invested, value, gain: value - invested, gainPct: invested ? (value / invested - 1) * 100 : null, xirr: flows.length ? yearly(all, flows[0].date, end.date) : null, nav: end.nav, units },
    before: src.before.map((r) => ({ date: r.date, moved: 0, source: r.value, target: 0, value: r.value })), value: src.value + value, start: src.start, end: src.end > end.date ? src.end : end.date, rows,
  };
}
