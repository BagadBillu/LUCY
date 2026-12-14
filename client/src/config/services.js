// Services shown on /services and /services/:slug. Edit text freely.
export const SERVICES = [
  {
    slug: 'mutual-funds', icon: '📈', title: 'Mutual Funds',
    short: 'SIP and lumpsum investing in equity, debt, hybrid, index and tax-saver funds.',
    intro: 'Mutual funds pool money from many investors and are managed by professional fund managers. Start with as little as ₹100–₹500 a month through a SIP and invest online in minutes.',
    points: ['Equity, debt, hybrid, index and ELSS (tax-saver) funds from leading AMCs', 'Monthly SIPs with auto-debit, or one-time lumpsum', 'Orders through BSE StAR MF or NSE NMF II', 'Portfolio tracking, statements and service requests'],
    minimum: '₹100–₹500 (varies by scheme)', regulator: 'SEBI & AMFI',
    cta: { to: '/mutual-funds', label: 'Explore funds' },
  },
  {
    slug: 'portfolio-management-services', icon: '💼', title: 'Portfolio Management (PMS)',
    short: 'Professionally managed, customised stock portfolios for larger investors.',
    intro: 'In PMS, a SEBI-registered portfolio manager holds a concentrated portfolio of stocks in your own demat account and manages it for you, with full visibility into every holding.',
    points: ['Discretionary and non-discretionary strategies', 'Securities held in your own name and demat account', 'Wide range of styles: large-cap, multi-cap, value, growth', 'Regular performance reports from the portfolio manager'],
    minimum: '₹50 lakh (SEBI minimum)', regulator: 'SEBI (Portfolio Managers Regulations)',
  },
  {
    slug: 'specialised-investment-funds', icon: '🧭', title: 'Specialised Investment Funds (SIF)',
    short: 'A newer SEBI product between mutual funds and PMS for experienced investors.',
    intro: 'Specialised Investment Funds are offered by mutual fund houses and can follow strategies that regular mutual funds cannot, such as long-short equity, with a higher minimum investment.',
    points: ['Offered by SEBI-registered mutual funds', 'Strategies beyond those allowed in regular schemes', 'Suitable for investors who understand higher risk', 'We help you compare strategies and complete paperwork'],
    minimum: '₹10 lakh (across SIF strategies of an AMC)', regulator: 'SEBI',
  },
  {
    slug: 'alternative-investment-funds', icon: '🏛️', title: 'Alternative Investment Funds (AIF)',
    short: 'Private equity, venture, private credit and long-short funds for HNIs.',
    intro: 'AIFs are privately pooled funds that invest in assets beyond listed stocks and bonds. They are meant for high-net-worth investors with a long horizon and high risk appetite.',
    points: ['Category I, II and III AIFs', 'Private equity, private credit, real estate and long-short strategies', 'Lock-in periods and limited liquidity – read the PPM carefully', 'Shortlisting and documentation support'],
    minimum: '₹1 crore (SEBI minimum)', regulator: 'SEBI (AIF Regulations)',
  },
  {
    slug: 'insurance', icon: '🛡️', title: 'Insurance',
    short: 'Life, health, motor and home insurance – plus renewals and claim support.',
    intro: 'The right insurance protects your family and your investments from life’s surprises. We help you choose adequate cover and stay with you through renewals and claims.',
    points: ['Term life insurance for income protection', 'Health insurance for the whole family', 'Motor and home/property insurance', 'Renewal reminders and claim assistance'],
    minimum: 'Depends on the plan', regulator: 'IRDAI',
  },
  {
    slug: 'bonds', icon: '📜', title: 'Bonds',
    short: 'Government, PSU and corporate bonds for regular, predictable income.',
    intro: 'Bonds pay fixed interest at set intervals and return your principal at maturity. They can bring stability and regular income to a portfolio.',
    points: ['Government securities, PSU and corporate bonds', 'Tax-free and taxable options', 'Credit ratings explained before you invest', 'Help with demat and settlement'],
    minimum: 'Usually ₹10,000 and above', regulator: 'SEBI / RBI',
  },
  {
    slug: 'corporate-fixed-deposits', icon: '🏦', title: 'Corporate Fixed Deposits',
    short: 'Fixed deposits with rated NBFCs and companies, often at higher rates than banks.',
    intro: 'Corporate FDs offer fixed returns for a chosen tenure. Rates can be higher than bank FDs, but they are not covered by DICGC deposit insurance, so credit quality matters.',
    points: ['Only well-rated issuers', 'Monthly, quarterly or cumulative interest', 'Senior citizen rates where offered', 'Clear explanation of risks before you invest'],
    minimum: 'Usually ₹5,000–₹25,000', regulator: 'RBI (for NBFCs)',
  },
  {
    slug: 'child-education-planning', icon: '🎓', title: 'Child Education Planning',
    short: 'Build a dedicated fund for your child’s higher education with a goal-based SIP.',
    intro: 'Education costs rise faster than general inflation. Starting early with a disciplined SIP can make a big difference to the amount you need to set aside each month.',
    points: ['Estimate the future cost of education', 'Goal-based SIP with annual step-up', 'Shift to safer funds as the goal approaches', 'Term and health cover to protect the plan'],
    minimum: 'Any SIP amount', regulator: '—',
    cta: { to: '/calculators?tab=goal', label: 'Open goal planner' },
  },
  {
    slug: 'nps', icon: '🧓', title: 'National Pension System (NPS)',
    short: 'Low-cost, government-regulated retirement savings with tax benefits.',
    intro: 'NPS is a voluntary, long-term retirement scheme regulated by PFRDA. You choose a pension fund manager and asset mix, and receive a pension plus a lump sum at retirement.',
    points: ['Tier I (retirement) and Tier II (flexible) accounts', 'Choice of equity, corporate bond and government bond allocation', 'Additional tax deductions as per current tax law', 'Help with account opening and contributions'],
    minimum: '₹1,000 a year (Tier I)', regulator: 'PFRDA',
  },
];

export const serviceBySlug = (slug) => SERVICES.find((s) => s.slug === slug);
