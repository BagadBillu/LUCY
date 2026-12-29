// Income-tax estimate for a resident individual, tax year (FY) 2026-27.
// Slabs, surcharge and cess were left unchanged by the Finance Act 2026.
// Covers normal income only (not capital gains, lottery or other special-rate income).
export const TAX_YEAR = '2026-27';

const NEW_SLABS = [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]];
const OLD_SLABS = {
  below60: [[250000, 0], [500000, 5], [1000000, 20], [Infinity, 30]],
  senior: [[300000, 0], [500000, 5], [1000000, 20], [Infinity, 30]],
  superSenior: [[500000, 0], [1000000, 20], [Infinity, 30]],
};
export const STANDARD_DEDUCTION = { new: 75000, old: 50000 };
export const REBATE = { new: { upTo: 1200000, max: 60000 }, old: { upTo: 500000, max: 12500 } };
// [income above, surcharge %]
const SURCHARGE = { new: [[20000000, 25], [10000000, 15], [5000000, 10]], old: [[50000000, 37], [20000000, 25], [10000000, 15], [5000000, 10]] };
const CESS = 4;

// Yearly limits on the common old-regime deductions.
export const LIMITS = { sec80C: 150000, sec80D: 100000, nps: 50000, homeLoanInterest: 200000 };

function slabTax(income, slabs) {
  let tax = 0;
  let from = 0;
  const rows = [];
  for (const [upTo, rate] of slabs) {
    const part = Math.max(Math.min(income, upTo) - from, 0);
    tax += (part * rate) / 100;
    rows.push({ from, upTo, rate, amount: part, tax: (part * rate) / 100 });
    if (income <= upTo) break;
    from = upTo;
  }
  return { tax, rows };
}

const positive = (n) => Math.max(Number(n) || 0, 0);

export function taxFor(regime, taxableIncome, ageGroup = 'below60') {
  const slabs = regime === 'new' ? NEW_SLABS : OLD_SLABS[ageGroup] || OLD_SLABS.below60;
  const { tax: basic, rows } = slabTax(taxableIncome, slabs);

  // Rebate for smaller incomes. In the new regime, just above ₹12 lakh the tax can
  // never be more than the income above ₹12 lakh (marginal relief).
  const r = REBATE[regime];
  let rebate = 0;
  if (taxableIncome <= r.upTo) rebate = Math.min(basic, r.max);
  else if (regime === 'new') rebate = Math.max(basic - (taxableIncome - r.upTo), 0);
  const afterRebate = basic - rebate;

  // Surcharge, with marginal relief at each threshold: tax + surcharge may not exceed
  // the same figure AT the threshold plus the income earned above it.
  const steps = SURCHARGE[regime];
  const step = steps.findIndex(([above]) => taxableIncome > above);
  let surcharge = 0;
  if (step >= 0) {
    const [above, rate] = steps[step];
    const lowerRate = steps[step + 1]?.[1] || 0;
    const cap = slabTax(above, slabs).tax * (1 + lowerRate / 100) + (taxableIncome - above);
    surcharge = Math.min((afterRebate * rate) / 100, Math.max(cap - afterRebate, 0));
  }
  const cess = ((afterRebate + surcharge) * CESS) / 100;
  // Total tax is rounded to the nearest ₹10, as on the return.
  return { taxableIncome, basic, rebate, surcharge, cess, total: Math.round((afterRebate + surcharge + cess) / 10) * 10, rows };
}

export function compareRegimes(input) {
  const salary = positive(input.salary);
  const other = positive(input.otherIncome);
  const gross = salary + other;
  const std = (regime) => Math.min(salary, STANDARD_DEDUCTION[regime]);
  const deductions =
    Math.min(positive(input.sec80C), LIMITS.sec80C) +
    Math.min(positive(input.sec80D), LIMITS.sec80D) +
    Math.min(positive(input.nps), LIMITS.nps) +
    Math.min(positive(input.homeLoanInterest), LIMITS.homeLoanInterest) +
    Math.min(positive(input.hra), salary);
  // Taxable income is rounded to the nearest ₹10 before tax is worked out.
  const taxable = (n) => Math.round(Math.max(n, 0) / 10) * 10;
  const fresh = { ...taxFor('new', taxable(gross - std('new'))), standardDeduction: std('new'), deductions: 0 };
  const old = { ...taxFor('old', taxable(gross - std('old') - deductions), input.ageGroup), standardDeduction: std('old'), deductions };
  const better = fresh.total === old.total ? 'same' : fresh.total < old.total ? 'new' : 'old';
  return { gross, new: fresh, old, better, saving: Math.abs(fresh.total - old.total) };
}
