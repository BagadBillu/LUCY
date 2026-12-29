// Work on one fund's NAV history. History is always [{date:'YYYY-MM-DD', nav}] oldest first.
import { addMonths, addDays, fromDmy, daysBetween } from './dates.js';
import { xirr } from './portfolio.js';

// mfapi.in JSON -> clean history. Drops zero/blank NAVs and duplicate dates.
export function fromMfapi(json) {
  const out = [];
  for (const row of [...(json?.data || [])].reverse()) {
    const date = fromDmy(row.date);
    const nav = Number(row.nav);
    if (date && nav > 0 && (!out.length || date > out[out.length - 1].date)) out.push({ date, nav });
  }
  return trimAtBreak(out);
}

// A one-day move beyond ±40% is a unit split or a data error, not a market move.
// Returns across it would be wrong, so keep only the NAVs after the last break.
export function trimAtBreak(history) {
  let start = 0;
  for (let i = 1; i < history.length; i++) {
    const change = history[i].nav / history[i - 1].nav;
    if (change > 1.4 || change < 0.6) start = i;
  }
  return start ? history.slice(start) : history;
}

// Adds AMFI's newer NAV when the history source is running a few days late.
export function withLatest(history, latest) {
  const last = history[history.length - 1];
  if (!latest || !(latest.nav > 0) || (last && latest.date <= last.date)) return history;
  if (last && (latest.nav / last.nav > 1.4 || latest.nav / last.nav < 0.6)) return history;
  return [...history, { date: latest.date, nav: latest.nav }];
}

// Last NAV on or before a date (binary search).
export function navOnOrBefore(history, date) {
  let lo = 0;
  let hi = history.length - 1;
  let found = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (history[mid].date <= date) { found = history[mid]; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}
export function navOnOrAfter(history, date) {
  let lo = 0;
  let hi = history.length - 1;
  let found = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (history[mid].date >= date) { found = history[mid]; hi = mid - 1; } else lo = mid + 1;
  }
  return found;
}

// Under one year: simple change. One year and above: yearly compounded rate.
export function returnOver(history, months) {
  const last = history[history.length - 1];
  if (!last) return null;
  const target = addMonths(last.date, -months);
  const base = navOnOrBefore(history, target);
  if (!base || base.date < addDays(target, -10)) return null;
  const growth = last.nav / base.nav;
  return (months < 12 ? growth - 1 : Math.pow(growth, 12 / months) - 1) * 100;
}

export function sinceStart(history) {
  if (history.length < 2) return null;
  const [a, b] = [history[0], history[history.length - 1]];
  const days = daysBetween(a.date, b.date);
  if (days < 365) return null;
  return { from: a.date, pct: (Math.pow(b.nav / a.nav, 365 / days) - 1) * 100 };
}

// Deepest fall from a previous high in the last `years` years.
export function worstFall(history, years = 5) {
  if (history.length < 30) return null;
  const from = addMonths(history[history.length - 1].date, -12 * years);
  let peak = null;
  let worst = { pct: 0 };
  for (const p of history) {
    if (p.date < from) continue;
    if (!peak || p.nav > peak.nav) peak = p;
    const pct = (p.nav / peak.nav - 1) * 100;
    if (pct < worst.pct) worst = { pct, from: peak.date, to: p.date };
  }
  return worst.pct < 0 ? worst : null;
}

// How ₹amount every month would actually have done in this fund.
export function sipHistory(history, years, amount = 1000) {
  const last = history[history.length - 1];
  if (!last) return null;
  const start = addMonths(last.date, -12 * years);
  if (!history.length || history[0].date > start) return null;
  let units = 0;
  const flows = [];
  for (let m = 0; m < 12 * years; m++) {
    const p = navOnOrAfter(history, addMonths(start, m));
    if (!p) break;
    units += amount / p.nav;
    flows.push({ date: p.date, amount: -amount });
  }
  const value = units * last.nav;
  flows.push({ date: last.date, amount: value });
  return { years, invested: amount * (flows.length - 1), value, xirr: xirr(flows) };
}

// Daily points for the last year and one point a week before that – enough for a
// smooth chart without sending thousands of rows to a phone.
export function forChart(history) {
  const last = history[history.length - 1];
  if (!last) return [];
  const daily = addMonths(last.date, -12);
  const out = [];
  let kept = '';
  history.forEach((p, i) => {
    if (p.date >= daily || i === 0 || daysBetween(kept, p.date) >= 7) { out.push([p.date, p.nav]); kept = p.date; }
  });
  return out;
}

export function fundStats(history) {
  const r = (m) => returnOver(history, m);
  return {
    returns: { m1: r(1), m3: r(3), m6: r(6), y1: r(12), y3: r(36), y5: r(60), y10: r(120), start: sinceStart(history) },
    sip: [1, 3, 5].map((y) => sipHistory(history, y)).filter(Boolean),
    worstFall: worstFall(history),
  };
}
