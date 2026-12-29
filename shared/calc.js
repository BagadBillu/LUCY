// Formulas behind every calculator. All are plain functions with no rounding
// inside, so the screen decides how to display the result.
//
// Conventions (same everywhere, so two calculators never disagree):
//  - a SIP/step-up/goal instalment is invested at the START of each month
//  - monthly rate = yearly rate ÷ 12 for SIPs, SWP, STP and EMI
//  - lumpsum and savings grow once a year at the yearly rate
//  - SWP withdraws at the END of each month

// AMFI Best Practices Circular 109/2023-24: an investor may choose an assumed
// return between 2% and 13% only.
export const RETURN_LIMITS = { min: 2, max: 13 };

const sipFactor = (i, n) => (i === 0 ? n : ((Math.pow(1 + i, n) - 1) / i) * (1 + i));
const monthly = (pct) => pct / 100 / 12;
const months = (years) => Math.round(years * 12);
// One row per completed year (plus the last part-year) for the bar charts.
const yearEnds = (n) => Array.from({ length: Math.ceil(n / 12) }, (_, k) => Math.min((k + 1) * 12, n));

export function sip(amount, ratePct, years) {
  const i = monthly(ratePct);
  const at = (n) => ({ invested: amount * n, value: amount * sipFactor(i, n) });
  const n = months(years);
  const end = at(n);
  return { ...end, gain: end.value - end.invested, series: yearEnds(n).map((m) => ({ year: m / 12, ...at(m) })) };
}

export function stepUpSip(amount, ratePct, years, stepUpPct) {
  const i = monthly(ratePct);
  const n = months(years);
  let value = 0;
  let invested = 0;
  let instalment = amount;
  const series = [];
  for (let m = 1; m <= n; m++) {
    if (m > 1 && (m - 1) % 12 === 0) instalment *= 1 + stepUpPct / 100;
    value = (value + instalment) * (1 + i);
    invested += instalment;
    if (m % 12 === 0 || m === n) series.push({ year: m / 12, invested, value });
  }
  return { invested, value, gain: value - invested, lastInstalment: instalment, series };
}

export function lumpsum(amount, ratePct, years) {
  const at = (y) => ({ invested: amount, value: amount * Math.pow(1 + ratePct / 100, y) });
  const end = at(years);
  return { ...end, gain: end.value - amount, series: yearEnds(months(years)).map((m) => ({ year: m / 12, ...at(m / 12) })) };
}

// Monthly SIP needed to have `target` after `years`, counting money already saved.
export function sipForTarget(target, ratePct, years, savings = 0) {
  const savingsGrown = savings * Math.pow(1 + ratePct / 100, years);
  const gap = Math.max(target - savingsGrown, 0);
  const n = months(years);
  const amount = n > 0 ? gap / sipFactor(monthly(ratePct), n) : gap;
  return { target, savingsGrown, gap, monthly: amount, sipInvested: amount * n, sipGrowth: gap - amount * n };
}

// Goal priced in today's money: inflate it first, then work out the SIP.
export function goalPlan({ costToday, years, ratePct, inflationPct, savings = 0 }) {
  const target = costToday * Math.pow(1 + inflationPct / 100, years);
  const plan = sipForTarget(target, ratePct, years, savings);
  const i = monthly(ratePct);
  const series = yearEnds(months(years)).map((m) => ({
    year: m / 12,
    invested: savings + plan.monthly * m,
    value: savings * Math.pow(1 + ratePct / 100, m / 12) + plan.monthly * sipFactor(i, m),
  }));
  return { ...plan, series };
}

// Money needed at retirement to pay `monthlyToday` (in today's prices) until lifeAge,
// with the withdrawal rising every year with inflation.
export function retirementCorpus({ age, retireAge, lifeAge, monthlyToday, inflationPct, postReturnPct }) {
  const yearsToGo = retireAge - age;
  const yearsAfter = lifeAge - retireAge;
  const firstYear = monthlyToday * 12 * Math.pow(1 + inflationPct / 100, yearsToGo);
  const real = (1 + postReturnPct / 100) / (1 + inflationPct / 100) - 1;
  const factor = Math.abs(real) < 1e-9 ? yearsAfter : ((1 - Math.pow(1 + real, -yearsAfter)) / real) * (1 + real);
  return { corpus: firstYear * factor, monthlyAtRetirement: firstYear / 12, yearsToGo, yearsAfter };
}

// The whole retirement plan: what to save now, and how the money is used up afterwards.
export function retirementPlan({ age, retireAge, lifeAge, monthlyToday, inflationPct, preReturnPct, postReturnPct }) {
  const need = retirementCorpus({ age, retireAge, lifeAge, monthlyToday, inflationPct, postReturnPct });
  const save = sipForTarget(need.corpus, preReturnPct, need.yearsToGo);
  return { ...need, sip: save.monthly, lumpsum: presentValue(need.corpus, preReturnPct, need.yearsToGo), series: useUp(need.corpus, need.monthlyAtRetirement * 12, inflationPct, postReturnPct, need.yearsAfter) };
}
export const presentValue = (amount, ratePct, years) => amount / Math.pow(1 + ratePct / 100, years);

// Money used up year by year: the expense is taken at the start of each year and rises with
// inflation; what is left earns the return. `balance` is what is there at the start of the year.
function useUp(corpus, firstYear, inflationPct, ratePct, years) {
  let balance = corpus;
  return Array.from({ length: Math.max(Math.round(years), 0) }, (_, k) => {
    const expense = firstYear * Math.pow(1 + inflationPct / 100, k);
    const row = { year: k + 1, expense, balance };
    balance = Math.max((balance - expense) * (1 + ratePct / 100), 0);
    return row;
  });
}

// Life cover a family needs: loans to repay, plus household expenses that rise with
// inflation while the part of the money not yet spent earns the FD rate.
export function lifeCover({ loan, monthlyExpense, fdPct, inflationPct, years }) {
  const household = retirementCorpus({ age: 0, retireAge: 0, lifeAge: years, monthlyToday: monthlyExpense, inflationPct, postReturnPct: fdPct }).corpus;
  return { loan, household, cover: loan + household, series: useUp(household, monthlyExpense * 12, inflationPct, fdPct, years) };
}

// The same SIP to the same end date, started `delayMonths` later.
export function delayCost(amount, ratePct, years, delayMonths) {
  const now = sip(amount, ratePct, years);
  const late = sip(amount, ratePct, Math.max(years - delayMonths / 12, 0));
  const i = monthly(ratePct);
  const series = yearEnds(months(years)).map((m) => ({ year: m / 12, now: amount * sipFactor(i, m), later: amount * sipFactor(i, Math.max(m - delayMonths, 0)) }));
  return { invested: now.invested, value: now.value, later: late.value, cost: now.value - late.value, notInvested: now.invested - late.invested, series };
}

export function swp(corpus, withdrawal, ratePct, years) {
  const i = monthly(ratePct);
  const n = months(years);
  let balance = corpus;
  let withdrawn = 0;
  let lasted = 0;
  const series = [];
  for (let m = 1; m <= n; m++) {
    if (balance > 0) {
      balance *= 1 + i;
      const w = Math.min(withdrawal, balance);
      balance = balance - w < 0.005 ? 0 : balance - w;
      withdrawn += w;
      lasted = m;
    }
    if (m % 12 === 0 || m === n) series.push({ year: m / 12, withdrawn, value: balance });
  }
  return { invested: corpus, withdrawn, balance, growth: balance + withdrawn - corpus, monthsLasted: lasted, ranOut: lasted < n || balance === 0, series };
}

export function stp(amount, transfer, sourcePct, targetPct, years) {
  const si = monthly(sourcePct);
  const ti = monthly(targetPct);
  const n = months(years);
  let source = amount;
  let target = 0;
  let transferred = 0;
  const series = [];
  for (let m = 1; m <= n; m++) {
    source *= 1 + si;
    target *= 1 + ti;
    const t = Math.min(transfer, source);
    source = source - t < 0.005 ? 0 : source - t;
    target += t;
    transferred += t;
    if (m % 12 === 0 || m === n) series.push({ year: m / 12, source, target, value: source + target, invested: amount });
  }
  return { invested: amount, source, target, transferred, value: source + target, gain: source + target - amount, series };
}

export function emi(loan, ratePct, years) {
  const i = monthly(ratePct);
  const n = months(years);
  const instalment = i === 0 ? loan / n : (loan * i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1);
  let balance = loan;
  let principal = 0;
  let interest = 0;
  const series = [];
  for (let m = 1; m <= n; m++) {
    const int = balance * i;
    interest += int;
    principal += instalment - int;
    balance = Math.max(balance - (instalment - int), 0);
    if (m % 12 === 0 || m === n) {
      series.push({ year: m / 12, principal, interest, balance: balance < 0.005 ? 0 : balance });
      principal = 0;
      interest = 0;
    }
  }
  return { emi: instalment, principal: loan, interest: instalment * n - loan, total: instalment * n, series };
}

export const cagr = (start, end, years) => (Math.pow(end / start, 1 / years) - 1) * 100;
