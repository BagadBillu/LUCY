// Business details used by the website AND the server.
// You do not have to edit this file: everything marked (admin) can be changed from
// the website itself – log in as Admin and open "Website settings".
export const SITE = {
  name: 'Alpha Moneyplant',                                   // (admin)
  company: 'Mraxx Capital',
  tagline: 'AMFI-registered Mutual Fund Distributor',         // wording required by AMFI
  since: 2003,
  arns: [                                                     // (admin)
    { arn: 'ARN-361392', holder: 'Alpha Moneyplant', from: '2026-05-22', till: '2029-05-21' },
  ],
  email: 'moneyplant.knw@gmail.com',                          // (admin)
  phones: ['+918120163163', '+918770062485'],                 // (admin)
  whatsapp: '918120163163',                                   // (admin)
  address: '334-335, 3rd Floor, Landmark One, Mansingka Chouraha, Khandwa (M.P.) 450001', // (admin)
  mapQuery: 'Landmark One, Mansingka Chouraha, Khandwa, Madhya Pradesh 450001',
  stats: [                                                    // (admin)
    { value: '25+', label: 'HNIs & NRIs Clients' },
    { value: '1300+', label: 'Clients Across India' },
    { value: '₹90 crores', label: 'in AUM' },
    { value: '20+', label: 'Years of Continuous Service' },
  ],
  social: {                                                   // (admin)
    facebook: 'https://www.facebook.com/profile.php?id=61589620085673',
    instagram: 'https://www.instagram.com/alphamoneyplant_/',
    linkedin: 'https://www.linkedin.com/company/alpha-moneyplant',
    x: '',
  },
  app: {
    android: 'https://play.google.com/store/apps/details?id=com.alphamoneyplant.moneyplant',
    ios: 'https://apps.apple.com/us/app/alpha-money-plant/id6745220092',
  },
  grievance: { officer: '', hours: '24 business hours' },     // (admin) officer = person who handles complaints
  // Fund houses and insurers shown on your present website. AMFI wants this list on the
  // site; it is shown as plain names because AMC logos need each AMC's written approval.
  amcs: ['Aditya Birla Sun Life Mutual Fund', 'Axis Mutual Fund', 'Bajaj Finserv Mutual Fund', 'Bandhan Mutual Fund', 'Bank of India Mutual Fund', 'Baroda BNP Paribas Mutual Fund', 'Canara Robeco Mutual Fund', 'Franklin Templeton Mutual Fund'], // (admin)
  insurers: ['Bharti AXA Life Insurance', 'Care Health Insurance', 'HDFC ERGO', 'ICICI Lombard', 'LIC of India', 'Royal Sundaram General Insurance', 'SBI General Insurance', 'Star Health Insurance', 'Tata AIG Insurance'], // (admin)
  // Needed before shares can be bought through the site (see README, "Stocks").
  broker: { name: '', url: '', sebiReg: '' },                 // (admin)
};

// Websites of the fund houses above (used by the partner tiles).
export const PARTNER_SITES = {
  'Aditya Birla Sun Life Mutual Fund': 'https://mutualfund.adityabirlacapital.com/', 'Axis Mutual Fund': 'https://www.axismf.com/', 'Bajaj Finserv Mutual Fund': 'https://www.bajajamc.com/', 'Bandhan Mutual Fund': 'https://bandhanmutual.com/',
  'Bank of India Mutual Fund': 'https://www.boimf.in/', 'Baroda BNP Paribas Mutual Fund': 'https://www.barodabnpparibasmf.in/', 'Canara Robeco Mutual Fund': 'https://www.canararobeco.com/', 'Franklin Templeton Mutual Fund': 'https://www.franklintempletonindia.com/',
};

export const RISK_LINE = 'Mutual Fund investments are subject to market risks, read all scheme related documents carefully.';
export const PAST_LINE = 'Past performance may or may not be sustained in future and is not a guarantee of any future returns.';

// Average yearly returns AMFI allows distributors to use in illustrations
// (AMFI circular 109-A of 10 Sep 2024: mean of 10-year rolling returns, 1 Jun 2014 – 31 May 2024).
export const ILLUSTRATION = {
  equity: { rate: 12.42, basis: 'Nifty 50' },
  hybrid: { rate: 10.97, basis: '75% Nifty 50 + 25% debt' },
  gold: { rate: 8.84, basis: 'Gold' },
  debt: { rate: 7.85, basis: 'CRISIL Composite Bond Index' },
  source: 'AMFI circular 109-A, 10 Sep 2024 (mean of 10-year rolling returns, 1 Jun 2014 – 31 May 2024)',
};

// Commission the AMCs pay us, % a year of the money invested. It is already inside the
// fund's expense ratio, so the investor never pays it separately.
// [category, 1st year, 2nd year onwards]
export const COMMISSION = [
  ['Arbitrage Funds', '0.05% to 0.60%', '0.05% to 0.60%'],
  ['ELSS Funds', '0.50% to 1.25%', '0.50% to 1.25%'],
  ['Equity Oriented Funds', '0.50% to 1.25%', '0.50% to 1.25%'],
  ['Aggressive Hybrid Equity Funds', '0.50% to 1.25%', '0.50% to 1.25%'],
  ['Fixed Maturity Plans', '0.05% to 0.50%', '0.05% to 0.50%'],
  ['Fund of Funds', '0.25% to 1%', '0.25% to 1%'],
  ['Gilt Funds', '0.25% to 1%', '0.05% to 0.65%'],
  ['Hybrid Debt Funds', '0.05% to 0.75%', '0.05% to 0.75%'],
  ['Income Funds', '0.05% to 1%', '0.05% to 1%'],
  ['Index Funds', '0.01% to 0.75%', '0.01% to 0.75%'],
  ['Liquid Funds / Ultra Short-Term Funds', '0.05% to 0.50%', '0.05% to 0.50%'],
  ['Short-Term Income Funds', '0.05% to 0.65%', '0.05% to 0.65%'],
  ['Thematic / Sector Funds', '0.50% to 1.25%', '0.50% to 1.25%'],
];
const COMMISSION_ROW = {
  arbitrage: 0, elss: 1, 'aggressive-hybrid': 3, 'balanced-hybrid': 3, 'balanced-advantage': 3, 'multi-asset': 3, 'equity-savings': 7, 'conservative-hybrid': 7,
  'fof-overseas': 5, 'fof-domestic': 5, gilt: 6, 'gilt-10yr': 6, index: 9, liquid: 10, overnight: 10, 'ultra-short': 10, 'low-duration': 11, 'money-market': 11,
  'short-duration': 11, 'sectoral-thematic': 12, 'medium-duration': 8, 'medium-to-long': 8, 'long-duration': 8, 'dynamic-bond': 8, 'corporate-bond': 8, 'credit-risk': 8,
  'banking-psu': 8, floater: 8, 'sectoral-debt': 8,
};
export const commissionFor = (categoryKey) => COMMISSION[COMMISSION_ROW[categoryKey] ?? 2];

export const phoneText = (p) => p.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');
