// Every slider calculator as plain data: its questions, limits and results.
// The page, the PDF report and the tests all use this one table.
import * as calc from './calc.js';

// `slide`: the slider ends here; larger amounts can still be typed.
const money = (key, label, start, min, max, step) => ({ key, label, start, min, max, step, money: true });
const whole = (key, label, start, min, max, unit = 'years') => ({ key, label, start, min, max, step: 1, unit });
const percent = (key, label, start, min, max) => ({ key, label, start, min, max, step: 0.1, unit: 'percent' });
// AMFI allows an assumed mutual fund return between 2% and 13% only.
const growth = (label, start, key = 'rate') => percent(key, label, start, calc.RETURN_LIMITS.min, calc.RETURN_LIMITS.max);

const OWN_RETURN = 'You choose the return; AMFI allows 2% to 13% for such examples. This is an illustration, not a promise: mutual funds do not offer fixed or assured returns.';
const START_OF_MONTH = 'Each instalment is counted from the start of the month.';

// Stacked bars: what was paid in at the bottom, what it earned on top.
const STACK = [{ key: 'invested', label: 'Invested Amount', color: 'green' }, { key: 'growth', label: 'Growth', color: 'white' }];
const stack = (title, series, x = (r) => r.year, xName = 'Year') => ({
  title, kind: 'stack', xName, lines: STACK,
  rows: series.map((r) => ({ x: x(r), invested: r.invested, growth: Math.max(r.value - r.invested, 0) })),
  total: 'Total Value',
});
const share = (title, a, b) => ({ title, parts: [{ label: a[0], value: a[1], color: 'green' }, { label: b[0], value: b[1], color: 'white' }] });
const investedReturn = (title, invested, gain) => share(title, ['Invested', invested], ['Return', gain]);

// Marriage, education, house, car and vacation: the same plan with other words.
function goal({ cost, years, rate, inflation }) {
  const p = calc.goalPlan({ costToday: cost, years, ratePct: rate, inflationPct: inflation });
  return { ...p, once: calc.presentValue(p.target, rate, years) };
}
const childGoal = ({ from, costLabel, word, start, minStart, pie, chart, order }) => ({
  fields: [whole('age', 'Current Age', 10, 1, 30), whole('at', `Age at the Start of ${from}`, start, minStart, 50), money('cost', costLabel, 500000, 1000, 10000000, 1000), growth('Expected Return (%)', 7), percent('inflation', 'Inflation Rate (%)', 5, 1, 30)],
  tidy: (v) => ({ ...v, at: Math.max(v.at, v.age + 1) }),
  limits: (v) => ({ at: { min: Math.max(minStart, v.age + 1) } }),
  run: ({ age, at, ...v }) => {
    const p = goal({ ...v, years: at - age });
    const rows = [[`Current ${word} Expenses`, v.cost], [`Future ${word} Expenses`, p.target], ['Planning Through SIP', p.monthly], ['Planning Through Lumpsum', p.once]];
    return { rows: order.map((i) => rows[i]), pie: investedReturn(pie, p.sipInvested, p.sipGrowth), chart: stack(chart, p.series, (r) => age + r.year, 'Age') };
  },
  note: `${START_OF_MONTH} ${OWN_RETURN}`,
});
const buyGoal = ({ costLabel, cost, maxCost, yearsLabel, maxYears, rate, inflation, thing, once, pie, chart }) => ({
  fields: [money('cost', costLabel, cost, 1000, maxCost, 1000), whole('years', yearsLabel, 5, 1, maxYears), growth('Expected Return (%)', rate), percent('inflation', 'Inflation Rate (%)', inflation, 1, 20)],
  run: (v) => {
    const p = goal(v);
    return {
      rows: [[`Current Cost of ${thing}`, v.cost], [`Future Cost of ${thing}`, p.target], ['Planning Through SIP', p.monthly], [once, p.once]],
      pie: share(pie, ['Current Cost', v.cost], ['Rise in Cost', p.target - v.cost]),
      chart: stack(chart, p.series),
    };
  },
  note: `${START_OF_MONTH} ${OWN_RETURN}`,
});
const lasted = (months) => { const [y, m] = [Math.floor(months / 12), months % 12]; return [y && `${y} year${y > 1 ? 's' : ''}`, m && `${m} month${m > 1 ? 's' : ''}`].filter(Boolean).join(' '); };

export const TOOLS = {
  sip: {
    fields: [money('amount', 'Monthly investment (₹)', 5000, 100, 100000, 100), whole('years', 'Time period (Years)', 10, 1, 40), growth('Expected Return (%)', 12)],
    run: ({ amount, years, rate }) => {
      const r = calc.sip(amount, rate, years);
      return { rows: [['Invested Amount', r.invested], ['Growth', r.gain], ['Total Future Value', r.value]], pie: investedReturn('SIP Calculator - Pie Chart', r.invested, r.gain), chart: stack('SIP Projected Value', r.series) };
    },
    note: `${START_OF_MONTH} ${OWN_RETURN}`,
  },
  step: {
    fields: [money('amount', 'Monthly investment (₹)', 5000, 100, 100000, 100), whole('years', 'Time period (Years)', 10, 1, 40), growth('Expected Return (%)', 12), { ...percent('step', 'Step-up Rate (%)', 10, 1, 30), step: 1 }],
    run: ({ amount, years, rate, step }) => {
      const r = calc.stepUpSip(amount, rate, years, step);
      return { rows: [['Invested Amount', r.invested], ['Growth', r.gain], ['Total Future Value', r.value]], pie: investedReturn('Step Up Projection - Pie Chart', r.invested, r.gain), chart: stack('Step-Up Growth Projected Value', r.series), says: ['In the last year you invest {} a month.', r.lastInstalment] };
    },
    note: `The monthly amount rises once a year. ${START_OF_MONTH} ${OWN_RETURN}`,
  },
  lumpsum: {
    fields: [money('amount', 'Total Investment (₹)', 100000, 100, 10000000, 100), whole('years', 'Time Period (Years)', 10, 1, 40), growth('Expected Return (%)', 12)],
    run: ({ amount, years, rate }) => {
      const r = calc.lumpsum(amount, rate, years);
      return { rows: [['Invested Amount', r.invested], ['Wealth Gained', r.gain], ['Expected Amount', r.value]], pie: investedReturn('Lumpsum Calculator - Pie Chart', r.invested, r.gain), chart: stack('Lumpsum Projected Value', r.series) };
    },
    note: OWN_RETURN,
  },
  crorepati: {
    fields: [{ ...money('target', 'Target Wealth (₹)', 50000000, 100000, 1000000000, 100000), slide: 100000000 }, whole('age', 'Current Age', 25, 1, 80), whole('at', 'Age at the Time of Crorepati', 45, 10, 100), growth('Rate of Return (%)', 12), percent('inflation', 'Inflation Rate (%)', 6, 0, 20), { ...money('savings', 'Current Savings (₹)', 100000, 0, 1000000000, 1000), slide: 10000000 }],
    tidy: (v) => ({ ...v, at: Math.max(v.at, v.age + 1) }),
    limits: (v) => ({ at: { min: Math.max(10, v.age + 1) } }),
    run: ({ target, age, at, rate, inflation, savings }) => {
      const years = at - age;
      const p = calc.goalPlan({ costToday: target, years, ratePct: rate, inflationPct: inflation, savings });
      const invested = savings + p.sipInvested;
      const end = p.series[p.series.length - 1].value;
      return {
        rows: [['Targeted Wealth (Inflation Adjusted)', p.target], ['Growth of Savings', p.savingsGrown], ['Monthly SIP Required', p.monthly], [`Invested in ${years} year${years > 1 ? 's' : ''}`, p.sipInvested], ['SIP Growth', p.sipGrowth], ['Future Value of SIP', p.gap]],
        pie: investedReturn('Crorepati Planning Projection - Pie Chart', invested, Math.max(end - invested, 0)),
        chart: stack('Projected Value', p.series, (r) => age + r.year, 'Age'),
        ...(p.monthly === 0 ? { says: ['Your savings alone may reach this target.'] } : {}),
      };
    },
    note: `The target is first raised by inflation, so it buys the same as today. ${START_OF_MONTH} ${OWN_RETURN}`,
  },
  swp: {
    fields: [money('amount', 'Lumpsum Invested Amount (₹)', 1000000, 1000, 10000000, 1000), money('take', 'SWP Withdrawal Amount (₹)', 8000, 100, 100000, 100), whole('years', 'For a period of (years)', 10, 1, 30), growth('Expected Rate of Return (%)', 8)],
    run: ({ amount, take, years, rate }) => {
      const r = calc.swp(amount, take, rate, years);
      return {
        rows: [['Total Investment', r.invested], ['Total Withdrawal', r.withdrawn], ['Total Growth', r.growth], ['Current Value', r.balance]],
        pie: investedReturn('SWP Calculator - Pie Chart', r.invested, r.growth),
        chart: { title: 'SWP Calculator Projected Value', kind: 'stack', xName: 'Year', lines: [{ key: 'withdrawn', label: 'Withdrawn So Far', color: 'green' }, { key: 'left', label: 'Value Left', color: 'white' }], rows: r.series.map((s) => ({ x: s.year, withdrawn: s.withdrawn, left: s.value })), total: 'Together' },
        says: r.ranOut ? [`The money runs out after ${lasted(r.monthsLasted)}.`] : ['The money lasts for the whole period.'],
      };
    },
    note: `Money is withdrawn at the end of each month. ${OWN_RETURN}`,
  },
  stp: {
    fields: [money('amount', 'I want to invest in Source Fund (₹)', 500000, 1000, 10000000, 1000), { ...money('move', 'I want to transfer to Destination Fund (₹)', 20000, 100, 100000, 100), hint: 'Every month' }, whole('years', 'For a period of (years)', 3, 1, 30), growth('Expected Rate of Return from Source Fund (%)', 6, 'from'), growth('Expected Rate of Return from Destination Fund (%)', 12, 'to')],
    run: ({ amount, move, years, from, to }) => {
      const r = calc.stp(amount, move, from, to, years);
      return {
        rows: [['Invested Amount', r.invested], ['Balance in Source Fund', r.source], ['Amount Transferred to Destination Fund', r.transferred], ['Value of Destination Fund', r.target], ['Expected Amount (Both Funds)', r.value]],
        pie: investedReturn('STP Calculator - Pie Chart', r.invested, r.gain),
        chart: { title: 'STP Calculator Projected Value', kind: 'stack', xName: 'Year', lines: [{ key: 'source', label: 'Source Fund', color: 'green' }, { key: 'target', label: 'Destination Fund', color: 'white' }], rows: r.series.map((s) => ({ x: s.year, source: s.source, target: s.target })), total: 'Both Funds' },
      };
    },
    note: `The transfer is made at the end of each month, until the source fund is empty. Each transfer counts as a sale for tax. ${OWN_RETURN}`,
  },
  emi: {
    fields: [{ ...money('loan', 'Loan Amount (₹)', 100000, 1000, 100000000, 1000), slide: 10000000 }, whole('years', 'Loan Tenure (Years)', 5, 1, 40), percent('rate', 'Interest Rate (%)', 7, 1, 30)],
    run: ({ loan, years, rate }) => {
      const r = calc.emi(loan, rate, years);
      return {
        rows: [['Loan EMI', r.emi], ['Principal Loan Amount', r.principal], ['Total Interest Payable', r.interest], ['Total Payment (Principal + Interest)', r.total]],
        pie: share('EMI Breakdown - Pie Chart', ['Principal', r.principal], ['Interest', r.interest]),
        chart: { title: 'EMI Paid Each Year', kind: 'stack', xName: 'Year', lines: [{ key: 'principal', label: 'Principal', color: 'green' }, { key: 'interest', label: 'Interest', color: 'white' }], rows: r.series.map((s) => ({ x: s.year, principal: s.principal, interest: s.interest, balance: s.balance })), total: 'Paid in the Year', extra: [['balance', 'Loan Left']] },
      };
    },
    note: 'For a loan with a fixed rate. Your bank may round the EMI, charge fees or change the rate.',
  },
  retirement: {
    fields: [whole('age', 'Current Age (Y)', 30, 18, 75), whole('retire', 'Retirement Age (Y)', 60, 40, 80), whole('life', 'Life Expectancy (Y)', 85, 61, 100), money('monthly', 'Monthly Expenses (₹)', 40000, 1000, 1000000, 500), percent('inflation', 'Inflation Rate (%)', 7, 1, 20), growth('Pre-Retirement Return (%)', 12, 'pre'), growth('Post-Retirement Return (%)', 7, 'post')],
    tidy: (v) => { const retire = Math.max(v.retire, v.age + 1); return { ...v, retire, life: Math.max(v.life, retire + 1) }; },
    limits: (v) => ({ retire: { min: Math.max(40, v.age + 1) }, life: { min: Math.max(61, v.retire + 1) } }),
    run: ({ age, retire, life, monthly, inflation, pre, post }) => {
      const r = calc.retirementPlan({ age, retireAge: retire, lifeAge: life, monthlyToday: monthly, inflationPct: inflation, preReturnPct: pre, postReturnPct: post });
      return {
        rows: [['Future Monthly Expenses', r.monthlyAtRetirement], ['Required Corpus At Retirement', r.corpus], ['Planning Through SIP', r.sip], ['Planning Through Lump Sum', r.lumpsum]],
        pie: share('Future & Current Monthly Expenses Breakup - Pie Chart', ['Current Expenses', monthly], ['Rise by Retirement', r.monthlyAtRetirement - monthly]),
        chart: { title: 'Retirement Corpus Analysis', kind: 'used', xName: 'Age', lines: [{ key: 'expense', label: 'Annual Expense', color: 'green' }, { key: 'balance', label: 'Corpus Balance', color: 'white' }], rows: r.series.map((s) => ({ x: retire + s.year - 1, expense: s.expense, balance: s.balance })) },
      };
    },
    note: `Expenses are taken at the start of each year and keep rising with inflation. Pension, rent and other income are not counted. ${OWN_RETURN}`,
  },
  delay: {
    fields: [money('amount', 'Monthly SIP (₹)', 5000, 100, 100000, 100), whole('years', 'Time Period (Years)', 10, 1, 30), growth('Expected Return (%)', 7), whole('delay', 'Delay in Starting SIP (Months)', 6, 0, 24, 'months')],
    tidy: (v) => ({ ...v, delay: Math.min(v.delay, v.years * 12 - 1) }),
    limits: (v) => ({ delay: { max: Math.min(24, v.years * 12 - 1) } }),
    run: ({ amount, years, rate, delay }) => {
      const r = calc.delayCost(amount, rate, years, delay);
      return {
        rows: [['Total Invested without Delay', r.invested], ['Future Value without Delay', r.value], ['Cost of Delay in Future Value', r.cost], ['Future Value after Delay', r.later]],
        pie: share('Delay Planning Projection - Pie Chart', ['Value after Delay', r.later], ['Cost of Delay', r.cost]),
        chart: { title: 'Projected Value', kind: 'pair', xName: 'Year', lines: [{ key: 'later', label: 'After Delay', color: 'green' }, { key: 'now', label: 'Without Delay', color: 'white' }], rows: r.series.map((s) => ({ x: s.year, now: s.now, later: s.later })) },
        ...(delay ? { says: ['Of this cost, {} is simply the instalments you did not pay.', r.notInvested] } : {}),
      };
    },
    note: `Both SIPs end on the same day. ${START_OF_MONTH} ${OWN_RETURN}`,
  },
  life: {
    fields: [money('loan', 'Loan Amount (₹)', 1000000, 0, 50000000, 10000), percent('fd', 'Current FD Rate (%)', 7, 1, 15), percent('inflation', 'Inflation Rate (%)', 6, 1, 20), whole('years', 'Protection Duration (Y)', 20, 1, 40), money('monthly', 'Monthly Expenses (₹)', 50000, 1000, 1000000, 500)],
    run: ({ loan, fd, inflation, years, monthly }) => {
      const r = calc.lifeCover({ loan, monthlyExpense: monthly, fdPct: fd, inflationPct: inflation, years });
      return {
        rows: [['Total Insurance Cover', r.cover], ['Loan Repayment', r.loan], ['Household Expenses', r.household]],
        pie: share('Life Insurance Breakup - Pie Chart', ['Loan Repayment', r.loan], ['Household Expenses', r.household]),
        chart: { title: 'Life Insurance Coverage Projected Value', kind: 'used', xName: 'Year', lines: [{ key: 'expense', label: 'Annual Expense', color: 'green' }, { key: 'balance', label: 'Cover Left', color: 'white' }], rows: r.series.map((s) => ({ x: s.year, expense: s.expense, balance: s.balance })) },
      };
    },
    note: 'The cover repays the loan at once; the rest is kept in a bank FD and pays the household expenses, which rise with inflation. Take off any life cover and savings your family already has. This is a general calculation, not a recommendation of any policy.',
  },
  marriage: childGoal({ from: 'Marriage', costLabel: 'Current Expenses (₹)', word: 'Marriage', start: 25, minStart: 18, pie: 'Marriage Planning Projection - Pie Chart', chart: 'Marriage Plan Projected Value', order: [0, 1, 2, 3] }),
  education: childGoal({ from: 'Education', costLabel: 'Current Education Expenses (₹)', word: 'Education', start: 18, minStart: 3, pie: 'Education Planning Projection - Pie Chart', chart: 'Education Plan Projected Value', order: [0, 1, 3, 2] }),
  house: buyGoal({ costLabel: 'Current Cost (₹)', cost: 10000000, maxCost: 100000000, yearsLabel: 'After How Many Years?', maxYears: 40, rate: 5, inflation: 5, thing: 'House', once: 'Planning Through Lumpsum', pie: 'Cost Breakdown - Pie Chart', chart: 'House Planning Projected Value' }),
  car: buyGoal({ costLabel: 'Current Car Cost (₹)', cost: 1000000, maxCost: 10000000, yearsLabel: 'Years Until Purchase', maxYears: 30, rate: 12, inflation: 6, thing: 'Car', once: 'Planning Through Lump Sum', pie: 'Current & Future Cost Of Car Breakup - Pie Chart', chart: 'Car Planning Projected Value' }),
  vacation: buyGoal({ costLabel: 'Current Vacation Expenses (₹)', cost: 100000, maxCost: 10000000, yearsLabel: 'Years Until Vacation', maxYears: 30, rate: 12, inflation: 6, thing: 'Vacation', once: 'Planning Through Lump Sum', pie: 'Current & Future Cost Of Vacation Breakup - Pie Chart', chart: 'Vacation Planning Projected Value' }),
};

export const startValues = (tool) => Object.fromEntries(tool.fields.map((f) => [f.key, f.start]));
// Keeps answers that belong together sensible, for example retirement age after the present age.
export const tidy = (tool, values) => (tool.tidy ? tool.tidy(values) : values);
export const fieldsFor = (tool, values) => { const l = tool.limits?.(values) || {}; return tool.fields.map((f) => ({ ...f, ...l[f.key] })); };
