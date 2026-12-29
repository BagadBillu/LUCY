// The list of every calculator and performance tool: address, card text and page heading.
// The questions and formulas are in shared/tools.js.
export const TOOL_GROUPS = [
  { key: 'calculators', label: 'Calculators', icon: 'calc-fill' },
  { key: 'planning', label: 'Planning Tools', icon: 'bulb' },
  { key: 'performance', label: 'Performance', icon: 'graph-up' },
];

const calc = (key, slug, name, text, extra) => ({ key, group: 'calculators', path: `/tools/calculators/${slug}`, name, title: name, text, ...extra });
const plan = (key, slug, name, text, extra) => ({ ...calc(key, slug, name, text, extra), group: 'planning' });
const perf = (key, slug, name, text) => ({ key, group: 'performance', path: `/performance/${slug}`, name, title: name, text });

export const CALCULATORS = [
  calc('sip', 'sip-calculator', 'SIP Calculator', 'Estimate your future wealth with regular monthly SIP investments over a chosen period.', { subtitle: 'Systematic Investment Plan' }),
  calc('step', 'step-calculator', 'Step Up SIP Calculator', 'Plan investments with annual SIP increases to reach your wealth goals more efficiently.', { title: 'Step Up Calculator', subtitle: 'Step Up SIP' }),
  calc('lumpsum', 'lumpsum-calculator', 'Lumpsum Calculator', 'Calculate the future value of a one-time lumpsum investment over a specific duration.'),
  calc('crorepati', 'crorepati-calculator', 'Crorepati Calculator', 'Find how much and how long to invest monthly to reach ₹1 crore or more.'),
  calc('swp', 'swp-calculator', 'SWP Calculator', 'See how long your savings last when you withdraw a fixed amount every month.', { subtitle: 'Systematic Withdrawal Plan' }),
  calc('stp', 'stp-calculator', 'STP Calculator', 'See what happens when you move money from one fund to another in monthly steps.', { subtitle: 'Systematic Transfer Plan' }),
  calc('emi', 'emi-plan', 'EMI Calculator', 'Know your loan EMIs based on interest rate, tenure, and repayment capacity.', { subtitle: 'Equated Monthly Installment' }),
  calc('tax', 'tax-calculator', 'Tax Calculator', 'Know your tax liability and maximize your savings effortlessly.', { subtitle: 'Tax Saving & Planning' }),

  plan('retirement', 'retirement-plan', 'Retirement Planning Calculator', 'Determine the savings required today to enjoy a financially secure retirement life.', { subtitle: 'Future Income Planning' }),
  plan('delay', 'delay-plan', 'Delay Planning Calculator', 'Understand the cost of delaying your investments and the missed potential returns.', { title: 'Delay Cost Calculator', subtitle: 'Cost of Delay' }),
  plan('life', 'life-insurance-plan', 'Life Insurance Calculator', 'Find out the ideal insurance cover to protect your family’s financial future.', { title: 'Life Insurance Planning Calculator' }),
  plan('marriage', 'marriage-plan', 'Marriage Planning Calculator', 'Estimate how much to save and invest for your child’s wedding expenses.', { subtitle: 'Wedding Goal Planning' }),
  plan('education', 'education-plan', 'Education Planning Calculator', 'Plan for your child’s education by estimating future cost and required investment.'),
  plan('house', 'house-plan', 'House Planning Calculator', 'Assess how much to invest regularly to buy your dream home on time.', { subtitle: 'Dream Home Planning' }),
  plan('car', 'car-plan', 'Car Planning Calculator', 'Figure out how much to save monthly for buying your desired car model.', { subtitle: 'Dream Car Planning' }),
  plan('vacation', 'vacation-plan', 'Vacation Planning Calculator', 'Calculate how much to invest to fund your dream vacation or international trip.', { title: 'Vacation Plan Calculator', subtitle: 'Holiday Planning' }),

  perf('sip-performance', 'sip-performance', 'SIP Performance', 'Track historical returns of SIP investments in mutual funds over different durations.'),
  perf('stp-performance', 'stp-performance', 'STP Performance', 'Analyse the performance of Systematic Transfer Plans across multiple schemes and timelines.'),
  perf('swp-performance', 'swp-performance', 'SWP Performance', 'Review how Systematic Withdrawal Plans have performed in past market cycles.'),
  perf('scheme-performance', 'scheme-performance', 'Scheme Performance', 'Evaluate the returns of individual mutual fund schemes over different time periods.'),
  perf('fund-performance', 'fund-performance', 'Fund Performance', 'Get insights into how mutual fund categories or AMCs are performing recently.'),
];
export const calculatorByPath = Object.fromEntries(CALCULATORS.map((c) => [c.path, c]));
