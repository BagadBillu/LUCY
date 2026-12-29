// The goal planner on the home page: turns the answers into an illustration.
// Growth rates are the ones AMFI allows distributors to use (shared/site.js).
import { retirementCorpus, sip, sipForTarget } from './calc.js';
import { ILLUSTRATION } from './site.js';

const LIFE_AGE = 85;        // money after retirement is planned up to this age
const AFTER_RETIREMENT = 7; // yearly growth assumed after retirement, in %

// Money needed soon should not depend on the share market.
export function mixFor(years) {
  if (years >= 7) return { key: 'equity', label: 'Equity funds', why: 'You have 7 years or more, so there is time to recover from market falls.' };
  if (years >= 3) return { key: 'hybrid', label: 'Hybrid funds', why: 'For 3 to 7 years, a mix of shares and bonds keeps the ups and downs smaller.' };
  return { key: 'debt', label: 'Debt funds', why: 'For less than 3 years, steadier debt funds suit better than shares.' };
}

// Checks the answers. Returns { key: message } for the ones that need fixing.
export function goalProblems(goal, a) {
  const bad = {};
  for (const q of goal.questions) {
    const v = a[q.key];
    if (v === undefined || v === null || v === '') continue;
    if (!Number.isFinite(v) || v < q.min || v > q.max) bad[q.key] = `Please enter a number from ${q.min.toLocaleString('en-IN')} to ${q.max.toLocaleString('en-IN')}.`;
  }
  if (goal.key === 'retirement' && !bad.age && !bad.retireAge && a.age && a.retireAge && a.retireAge <= a.age) bad.retireAge = 'This must be more than your age today.';
  return bad;
}

export function planGoal(goal, a) {
  let years; let target; let monthlyLater = null;
  if (goal.key === 'retirement') {
    const r = retirementCorpus({ age: a.age, retireAge: a.retireAge, lifeAge: LIFE_AGE, monthlyToday: a.monthlyExpense, inflationPct: goal.inflation, postReturnPct: AFTER_RETIREMENT });
    years = r.yearsToGo;
    target = r.corpus;
    monthlyLater = r.monthlyAtRetirement;
  } else {
    years = a.years;
    target = a.costToday * Math.pow(1 + goal.inflation / 100, years);
  }
  const mix = mixFor(years);
  const { rate, basis } = ILLUSTRATION[mix.key];
  const grown = sip(a.monthly, rate, years);
  const needed = sipForTarget(target, rate, years).monthly;
  return {
    years, target, monthlyLater, mix, rate, basis, monthly: a.monthly, needed, invested: grown.invested, value: grown.value,
    share: target > 0 ? Math.min(grown.value / target, 1) : 1, enough: grown.value >= target, inflation: goal.inflation,
    notes: goal.key === 'retirement' ? `Expenses rise ${goal.inflation}% a year, money is needed up to age ${LIFE_AGE}, and savings grow ${AFTER_RETIREMENT}% a year after retirement.` : goal.inflation ? `The cost rises ${goal.inflation}% a year.` : '',
  };
}
