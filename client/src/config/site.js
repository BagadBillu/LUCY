// ── Edit your business details here. Everything on the site reads from this file. ──
export const SITE = {
  name: 'Alpha Money Plant',
  tagline: 'Grow your wealth, one SIP at a time.',
  domain: 'alphamoneyplant.com', // TODO: your exact GoDaddy domain
  // TODO: replace with the real ARN numbers and holder names from your AMFI certificates
  distributors: [
    { name: 'Distributor 1 (your name)', arn: 'ARN-000000', validTill: 'DD-MM-YYYY' },
    { name: 'Distributor 2 (father’s name)', arn: 'ARN-000000', validTill: 'DD-MM-YYYY' },
  ],
  email: 'hello@alphamoneyplant.com', // TODO
  phone: '+91 00000 00000', // TODO
  whatsapp: '910000000000', // TODO: digits only, with country code
  address: 'Office address, City, State – PIN', // TODO
  hours: 'Mon–Sat, 10:00 AM – 6:00 PM',
  // Stock broking partner (needed for stocks – see the Stocks page)
  brokerPartner: {
    name: '', // e.g. the SEBI-registered broker you are an Authorised Person of
    accountOpenUrl: '',
    sebiRegNo: '',
  },
  grievance: {
    officer: 'Grievance officer name', // TODO
    email: 'grievance@alphamoneyplant.com', // TODO
  },
};

export const RISK_LINE =
  'Mutual Fund investments are subject to market risks, read all scheme related documents carefully.';

// Indicative trail commission we receive from AMCs, by category (% per year of the
// amount invested, already included in the scheme's expense ratio – NOT charged extra).
// TODO: update these from the AMC commission structures you receive each quarter.
export const COMMISSION_RANGES = [
  { match: /hybrid|balanced|arbitrage|asset allocation|equity savings/i, label: 'Hybrid funds', range: '0.20% – 1.20%' },
  { match: /index|etf|fund of funds|fof/i, label: 'Index funds & FoFs', range: '0.10% – 0.60%' },
  { match: /liquid|overnight|money market|ultra short|low duration/i, label: 'Liquid & short-term debt', range: '0.02% – 0.30%' },
  { match: /debt|gilt|bond|duration|credit|corporate|banking|psu|income/i, label: 'Other debt funds', range: '0.10% – 0.90%' },
  { match: /elss|equity|cap|thematic|sectoral|focused|value|contra|dividend yield/i, label: 'Equity funds', range: '0.50% – 1.50%' },
];

export function commissionFor(category = '') {
  return COMMISSION_RANGES.find((c) => c.match.test(category)) || { label: 'This category', range: 'as per AMC structure' };
}
