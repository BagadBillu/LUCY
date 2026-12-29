// Risk Profile and Financial Health questionnaires: questions and scoring.

// Each option is worth 4 → 0, from "can take the most risk" to "least risk".
// `reverse` flips it. `kind` says what the answer measures:
//   capacity  – how much risk your situation allows
//   tolerance – how much risk you are comfortable with
//   horizon   – how long the money can stay invested (limits the result)
export const RISK_QUESTIONS = [
  { kind: 'capacity', q: 'I fall in the following age band:', options: ['Less than 30 yrs.', 'Between 30 to 40 yrs.', 'Between 40 to 50 yrs.', 'Between 50 to 55 yrs.', 'More than 55 yrs.'] },
  { kind: 'capacity', q: 'The portion of my monthly income that goes towards household expenses and payment of loan instalments is', options: ['Less than 30%', 'Between 30% to 40%', 'Between 40% to 50%', 'Between 50% to 60%', 'More than 60%'] },
  { kind: 'capacity', q: 'Have I planned for and kept funds aside for meeting my financial goals like marriage, purchase of a home, child’s higher education, etc.', options: ['I don’t expect to have any such expenses', 'Yes, I have made optimum provision for these expenses', 'I’m in the process of making optimum provision for these expenses', 'I have made a few provisions, might not be optimum', 'No, I do not have separate provision for these expenses'] },
  { kind: 'tolerance', q: '5 to 10 years from now, I expect my investments to be', options: ['Substantially greater than it is today', 'Greater than it is today', 'Somewhat more than what it is today', 'The same as it is today', 'Lesser than today'] },
  { kind: 'horizon', q: 'By when do you require this money from your proposed investments?', options: ['20 years or more', '15 – 20 years', '10 – 15 years', '5 – 10 years', 'Less than 5 years'] },
  { kind: 'tolerance', q: 'The asset mix that most closely matches my own preference is:', options: ['More than 80% Equity & less than 20% Fixed Return Earning Product', '60 – 80% Equity & 20 – 40% Fixed Return Earning Product', '40 – 60% Equity & 40 – 60% Fixed Return Earning Product', '20 – 40% Equity & 60 – 80% Fixed Return Earning Product', 'Less than 20% Equity & more than 80% Fixed Return Earning Product'] },
  { kind: 'tolerance', q: 'If my equity portfolio is losing money, I will sell & exit from the investment if my loss exceeds', options: ['More than 40%', '30 – 40%', '20 – 30%', '10 – 20%', 'Less than 10%'] },
  { kind: 'tolerance', q: 'I don’t feel sorry about some bad investment decisions', options: ['True', 'Partially True', 'Neutral', 'Mostly False', 'False'] },
  { kind: 'tolerance', reverse: true, q: 'I usually pick the tried & tested – the slow, safe, but sure investments:', options: ['True', 'Partially True', 'Neutral', 'Mostly False', 'False'] },
  { kind: 'capacity', q: 'My current and future income sources are', options: ['Very Stable', 'Stable', 'Somewhat Stable', 'Unstable', 'Very Unstable'] },
];

// `level` uses the words of the Risk-o-meter printed on every fund. The categories are
// ones that usually carry that label or a lower one; the page asks the investor to check
// the label of the fund itself, because it can differ.
export const RISK_BANDS = [
  { upTo: 20, name: 'Conservative Portfolio', level: 'Low', about: 'Keeping your money safe matters more to you than high growth.', categories: ['overnight', 'liquid'] },
  { upTo: 40, name: 'Moderately Conservative Portfolio', level: 'Low to Moderate', about: 'You can accept small ups and downs for a little more growth.', categories: ['liquid', 'money-market', 'short-duration'] },
  { upTo: 60, name: 'Moderate Portfolio', level: 'Moderate', about: 'You want some growth, but steadiness is just as important.', categories: ['short-duration', 'corporate-bond', 'banking-psu'] },
  { upTo: 80, name: 'Moderately Aggressive Portfolio', level: 'High', about: 'You can stay invested through market falls for long-term growth.', categories: ['equity-savings', 'balanced-advantage', 'multi-asset'] },
  { upTo: 100, name: 'Aggressive Portfolio', level: 'Very High', about: 'You are looking for long-term growth and can live with sharp falls on the way.', categories: ['large-cap', 'flexi-cap', 'mid-cap'] },
];

// Money needed soon should not be put at high risk, whatever the other answers say.
const HORIZON_LIMIT = [100, 100, 100, 80, 40];

export function riskScore(answers) {
  if (!Array.isArray(answers) || answers.length !== RISK_QUESTIONS.length) return null;
  const sums = { capacity: [0, 0], tolerance: [0, 0] };
  let limit = 100;
  for (let i = 0; i < RISK_QUESTIONS.length; i++) {
    const { kind, reverse } = RISK_QUESTIONS[i];
    const a = answers[i];
    if (!Number.isInteger(a) || a < 0 || a > 4) return null;
    if (kind === 'horizon') { limit = HORIZON_LIMIT[a]; continue; }
    sums[kind][0] += reverse ? a : 4 - a;
    sums[kind][1] += 4;
  }
  const capacity = Math.round((sums.capacity[0] / sums.capacity[1]) * 100);
  const tolerance = Math.round((sums.tolerance[0] / sums.tolerance[1]) * 100);
  // The result is the LOWER of what you can afford and what you are comfortable with.
  const base = Math.min(capacity, tolerance);
  const score = Math.min(base, limit);
  const band = RISK_BANDS.find((b) => score <= b.upTo);
  const reason =
    limit < base ? 'You need this money soon, so your score is limited whatever your other answers are.'
    : capacity < tolerance ? 'You are comfortable with more risk than your present situation allows, so we used the lower of the two.'
    : tolerance < capacity ? 'Your situation allows more risk than you are comfortable with, so we used the lower of the two.'
    : 'Your comfort with risk and your ability to take it match well.';
  return { score, capacity, tolerance, limitedByTime: limit < base, reason, ...band };
}

export const HEALTH_QUESTIONS = [
  { weight: 10, area: 'Budget', q: 'Have you prepared a budget for household expenses?', tip: 'List a month’s income and expenses. You cannot plan savings until you know where the money goes.' },
  { weight: 15, area: 'Emergency fund', q: 'Do you have at least 6 months of expenses set aside for an emergency?', tip: 'Build up 6 months of expenses in a savings account, FD or liquid fund before taking more risk.' },
  { weight: 15, area: 'Health insurance', q: 'Is your whole family covered by health insurance, apart from any cover from your employer?', tip: 'Office cover ends with the job. Take a separate family health policy.' },
  { weight: 15, area: 'Life insurance', q: 'If others depend on your income, do you have term insurance of at least 10 times your yearly income?', tip: 'A term plan costs little and replaces your income for the family.', na: true },
  { weight: 10, area: 'Loans', q: 'Are all your EMIs together less than 40% of your monthly income?', tip: 'Avoid new loans and repay the costliest one first until EMIs are below 40% of income.' },
  { weight: 5, area: 'Credit cards', q: 'Do you pay your credit card bills in full every month?', tip: 'Card interest is often 36% a year or more. Clear the full bill each month.', na: true },
  { weight: 10, area: 'Regular investing', q: 'Do you invest at least 20% of your income every month?', tip: 'Start with what you can and raise it a little every year with a step-up SIP.' },
  { weight: 10, area: 'Goals', q: 'Have you written down your goals with an amount and a target year for each?', tip: 'Give each goal an amount and a year. Our goal planner shows the monthly SIP needed.' },
  { weight: 5, area: 'Nominees', q: 'Have you added nominees to your bank accounts, insurance and investments?', tip: 'Add or update nominees now. It saves your family a long process later.' },
  { weight: 5, area: 'Yearly review', q: 'Do you review your investments and insurance at least once a year?', tip: 'Fix one date a year for a review.' },
];

// answers: 'yes' | 'no' | 'na' (does not apply – left out of the score)
export function healthScore(answers) {
  if (!Array.isArray(answers) || answers.length !== HEALTH_QUESTIONS.length) return null;
  let got = 0;
  let of = 0;
  const gaps = [];
  HEALTH_QUESTIONS.forEach((x, i) => {
    if (answers[i] === 'na') return;
    of += x.weight;
    if (answers[i] === 'yes') got += x.weight;
    else gaps.push(x);
  });
  const score = of ? Math.round((got / of) * 100) : 0;
  const level = score >= 80 ? 'Strong' : score >= 60 ? 'Good, with a few gaps' : score >= 40 ? 'Needs attention' : 'At risk';
  return { score, level, gaps: gaps.sort((a, b) => b.weight - a.weight) };
}
