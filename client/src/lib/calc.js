// Standard financial formulas used by the calculators.

// SIP future value (payments at the start of each month)
export function sipFutureValue(monthly, annualRatePct, years) {
  const n = Math.round(years * 12);
  const i = annualRatePct / 100 / 12;
  const invested = monthly * n;
  const value = i === 0 ? invested : monthly * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
  return { invested, value, gain: value - invested };
}

// SIP that increases by stepUpPct every year
export function stepUpSip(monthly, annualRatePct, years, stepUpPct) {
  const i = annualRatePct / 100 / 12;
  let value = 0;
  let invested = 0;
  let amt = monthly;
  for (let m = 0; m < Math.round(years * 12); m++) {
    if (m > 0 && m % 12 === 0) amt *= 1 + stepUpPct / 100;
    value = (value + amt) * (1 + i);
    invested += amt;
  }
  return { invested, value, gain: value - invested };
}

export function lumpsumFutureValue(amount, annualRatePct, years) {
  const value = amount * Math.pow(1 + annualRatePct / 100, years);
  return { invested: amount, value, gain: value - amount };
}

// Monthly SIP needed to reach a goal (goal entered in today's money, inflated)
export function goalSip(goalToday, years, annualRatePct, inflationPct) {
  const target = goalToday * Math.pow(1 + inflationPct / 100, years);
  const n = Math.round(years * 12);
  const i = annualRatePct / 100 / 12;
  const monthly = i === 0 ? target / n : target / (((Math.pow(1 + i, n) - 1) / i) * (1 + i));
  return { target, monthly, invested: monthly * n };
}

// Systematic withdrawal: how the corpus evolves
export function swp(corpus, monthlyWithdrawal, annualRatePct, years) {
  const i = annualRatePct / 100 / 12;
  let bal = corpus;
  let withdrawn = 0;
  let months = 0;
  for (; months < Math.round(years * 12); months++) {
    if (bal <= 0) break;
    const w = Math.min(monthlyWithdrawal, bal);
    bal = (bal - w) * (1 + i);
    withdrawn += w;
  }
  return { balance: Math.max(bal, 0), withdrawn, monthsLasted: months };
}

// CAGR between two NAVs
export const cagr = (start, end, years) => (Math.pow(end / start, 1 / years) - 1) * 100;

// Monthly SIP needed to build a target corpus, after counting existing savings
export function crorepati(target, years, annualRatePct, existing = 0) {
  const fvExisting = existing * Math.pow(1 + annualRatePct / 100, years);
  const gap = Math.max(target - fvExisting, 0);
  const n = Math.round(years * 12);
  const i = annualRatePct / 100 / 12;
  const monthly = gap === 0 ? 0 : i === 0 ? gap / n : gap / (((Math.pow(1 + i, n) - 1) / i) * (1 + i));
  return { monthly, fvExisting, invested: monthly * n + existing };
}

// Systematic Transfer Plan: lumpsum parked in a source (e.g. liquid) fund,
// a fixed amount moved monthly into a target (e.g. equity) fund.
export function stp(lumpsum, monthlyTransfer, sourceRatePct, targetRatePct, months) {
  const si = sourceRatePct / 100 / 12;
  const ti = targetRatePct / 100 / 12;
  let src = lumpsum;
  let tgt = 0;
  let transferred = 0;
  for (let m = 0; m < months; m++) {
    src *= 1 + si;
    const t = Math.min(monthlyTransfer, src);
    src -= t;
    tgt = (tgt + t) * (1 + ti);
    transferred += t;
  }
  return { source: src, target: tgt, total: src + tgt, transferred };
}

// Loan EMI (reducing balance)
export function emi(principal, annualRatePct, years) {
  const n = Math.round(years * 12);
  const i = annualRatePct / 100 / 12;
  const e = i === 0 ? principal / n : (principal * i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1);
  return { emi: e, total: e * n, interest: e * n - principal };
}
