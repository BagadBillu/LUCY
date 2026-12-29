// The eight calculators: address, name, subtitle, card text and icon.
export const CALCULATORS = [
  { key: 'sip', slug: 'sip-calculator', name: 'SIP Calculator', subtitle: 'SYSTEMATIC INVESTMENT PLAN', icon: 'calendar', text: 'Estimate your future wealth with regular monthly SIP investments over a chosen period.' },
  { key: 'step', slug: 'step-calculator', name: 'Step Up SIP Calculator', subtitle: 'STEP UP SIP', icon: 'trending-up', text: 'Plan investments with annual SIP increases to reach your wealth goals more efficiently.' },
  { key: 'lumpsum', slug: 'lumpsum-calculator', name: 'Lumpsum Calculator', subtitle: 'LUMPSUM', icon: 'wallet', text: 'Calculate the future value of a one-time lumpsum investment over a specific duration.' },
  { key: 'crorepati', slug: 'crorepati-calculator', name: 'Crorepati Calculator', subtitle: 'BECOME A CROREPATI', icon: 'gem', text: 'Find how much and how long to invest monthly to reach ₹1 crore or more.' },
  { key: 'swp', slug: 'swp-calculator', name: 'SWP Calculator', subtitle: 'SYSTEMATIC WITHDRAWAL PLAN', icon: 'hand-coins', text: 'See how long your savings last when you withdraw a fixed amount every month.' },
  { key: 'stp', slug: 'stp-calculator', name: 'STP Calculator', subtitle: 'SYSTEMATIC TRANSFER PLAN', icon: 'shuffle', text: 'See what happens when you move money from one fund to another in monthly steps.' },
  { key: 'emi', slug: 'emi-plan', name: 'EMI Calculator', subtitle: 'EQUATED MONTHLY INSTALLMENT', icon: 'percent', text: 'Know your loan EMIs based on interest rate, tenure, and repayment capacity.' },
  { key: 'tax', slug: 'tax-calculator', name: 'Tax Calculator', subtitle: 'TAX SAVING & PLANNING', icon: 'receipt', text: 'Compare the old and new tax regimes and see which one costs you less.' },
];
export const calculatorBySlug = Object.fromEntries(CALCULATORS.map((c) => [c.slug, c]));
