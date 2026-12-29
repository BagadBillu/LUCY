// Portfolio maths: which units are held, what they cost, what they earned.
//
// Units are sold first-in-first-out (FIFO), the order Indian mutual funds and the
// tax rules use. ELSS units are locked for 3 years from the date each was bought.
import { addYears, daysBetween } from './dates.js';
import { round2, round3 } from './money.js';

const ELSS_LOCK_YEARS = 3;
const EPS = 0.0005;

// flows: [{date, amount}] – money paid is negative, money received is positive.
// Returns the yearly rate in %, or null when no meaningful rate exists.
export function xirr(flows) {
  if (!flows.some((f) => f.amount < 0) || !flows.some((f) => f.amount > 0)) return null;
  const start = flows.reduce((d, f) => (f.date < d ? f.date : d), flows[0].date);
  const parts = flows.map((f) => ({ t: daysBetween(start, f.date) / 365, a: f.amount }));
  if (parts.every((p) => p.t === 0)) return null;
  const npv = (r) => parts.reduce((s, p) => s + p.a / Math.pow(1 + r, p.t), 0);
  // Bisection cannot run away the way Newton's method can on odd cash flows.
  let lo = -0.9999;
  let hi = 10;
  let fLo = npv(lo);
  const fHi = npv(hi);
  if (!Number.isFinite(fLo) || !Number.isFinite(fHi) || fLo * fHi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const f = npv(mid);
    if (Math.abs(f) < 1e-7 || hi - lo < 1e-10) return mid * 100;
    if (fLo * f < 0) hi = mid;
    else { lo = mid; fLo = f; }
  }
  return ((lo + hi) / 2) * 100;
}

// txns: [{type:'BUY'|'SELL', date, units, amount, nav, id}]
export function buildLots(txns) {
  const sorted = txns
    .map((t, i) => ({ ...t, i }))
    .sort((a, b) => (a.date === b.date ? (a.type === b.type ? a.i - b.i : a.type === 'BUY' ? -1 : 1) : a.date < b.date ? -1 : 1));
  const lots = [];
  const sales = [];
  for (const t of sorted) {
    if (t.type === 'BUY') {
      lots.push({ id: t.id, date: t.date, units: t.units, left: t.units, cost: t.amount, nav: t.nav });
      continue;
    }
    let need = t.units;
    for (const lot of lots) {
      if (need <= EPS) break;
      if (lot.left <= EPS) continue;
      const units = Math.min(lot.left, need);
      const cost = (lot.cost * units) / lot.units;
      const value = (t.amount * units) / t.units;
      sales.push({ sellId: t.id, buyDate: lot.date, sellDate: t.date, days: daysBetween(lot.date, t.date), units: round3(units), cost: round2(cost), value: round2(value), gain: round2(value - cost) });
      lot.left = round3(lot.left - units);
      need = round3(need - units);
    }
  }
  return { lots: lots.filter((l) => l.left > EPS), sales };
}

export const unlockDate = (lot, isElss) => (isElss ? addYears(lot.date, ELSS_LOCK_YEARS) : lot.date);

export function unitsAvailable(txns, { isElss = false, today }) {
  const { lots } = buildLots(txns);
  const total = round3(lots.reduce((s, l) => s + l.left, 0));
  const free = round3(lots.filter((l) => unlockDate(l, isElss) <= today).reduce((s, l) => s + l.left, 0));
  const next = lots.map((l) => unlockDate(l, isElss)).filter((d) => d > today).sort()[0] || null;
  return { total, free, locked: round3(total - free), nextUnlock: next };
}

// One row per fund. `nav` may be null when the price is not available right now; the
// value is then left empty instead of being shown as zero.
export function holdingFor(txns, { nav, prevNav, isElss = false, today }) {
  const { lots, sales } = buildLots(txns);
  const units = round3(lots.reduce((s, l) => s + l.left, 0));
  const invested = round2(lots.reduce((s, l) => s + (l.cost * l.left) / l.units, 0));
  const realised = round2(sales.reduce((s, x) => s + x.gain, 0));
  const value = nav > 0 ? round2(units * nav) : null;
  const first = txns.reduce((d, t) => (!d || t.date < d ? t.date : d), '');
  const flows = txns.map((t) => ({ date: t.date, amount: t.type === 'BUY' ? -t.amount : t.amount }));
  if (value > 0) flows.push({ date: today, amount: value });
  // A yearly rate on a few weeks of data is misleading, so it is shown after one year.
  const oldEnough = first && daysBetween(first, today) >= 365;
  return {
    units, invested, value, realised, sales,
    gain: value === null ? null : round2(value - invested),
    gainPct: value === null || !invested ? null : ((value - invested) / invested) * 100,
    dayChange: nav > 0 && prevNav > 0 ? round2(units * (nav - prevNav)) : null,
    xirr: oldEnough && (value !== null || units === 0) ? xirr(flows) : null,
    ...(({ free, locked, nextUnlock }) => ({ freeUnits: free, lockedUnits: locked, nextUnlock }))(unitsAvailable(txns, { isElss, today })),
    flows, firstDate: first,
  };
}

export function portfolioTotals(holdings, today) {
  const priced = holdings.filter((h) => h.value !== null);
  const invested = round2(priced.reduce((s, h) => s + h.invested, 0));
  const value = round2(priced.reduce((s, h) => s + h.value, 0));
  const first = holdings.reduce((d, h) => (h.firstDate && (!d || h.firstDate < d) ? h.firstDate : d), '');
  const oldEnough = first && daysBetween(first, today) >= 365;
  return {
    invested, value,
    gain: round2(value - invested),
    gainPct: invested ? ((value - invested) / invested) * 100 : null,
    realised: round2(holdings.reduce((s, h) => s + h.realised, 0)),
    dayChange: priced.some((h) => h.dayChange !== null) ? round2(priced.reduce((s, h) => s + (h.dayChange || 0), 0)) : null,
    xirr: oldEnough && priced.length === holdings.length ? xirr(holdings.flatMap((h) => h.flows)) : null,
    unpriced: holdings.length - priced.length,
  };
}
