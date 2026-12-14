// ── Edit your business details here. Everything on the site reads from this file. ──
export const SITE = {
  name: 'Alpha Moneyplant',
  tagline: 'Simplifying investing for families since 2003.',
  city: 'Khandwa',
  domain: 'moneyplantknw.com', // TODO: change to the new domain you bought on GoDaddy
  since: 2003,
  // From your AMFI certificates. TODO: add the second ARN (your father's) and the holder names.
  distributors: [
    { name: 'Alpha Moneyplant', arn: 'ARN-361392', validFrom: '22-05-2026', validTill: '21-05-2029' },
    // { name: "Father's name", arn: 'ARN-XXXXXX', validFrom: 'DD-MM-YYYY', validTill: 'DD-MM-YYYY' },
  ],
  email: 'moneyplant.knw@gmail.com',
  phone: '+91 81201 63163',
  phone2: '+91 87700 62485',
  whatsapp: '918120163163',
  address: '334-335, 3rd Floor, Landmark One, Mansingka Chouraha, Khandwa (M.P.) 450001',
  mapsUrl: 'https://maps.google.com/?q=Landmark+One+Mansingka+Chouraha+Khandwa',
  hours: 'Mon–Sat, 10:00 AM – 6:00 PM',
  // Numbers shown on the home page. Keep them accurate – update as you grow.
  stats: [
    { value: '20+', label: 'Years of experience' },
    { value: '1,300+', label: 'Families served' },
    { value: '₹90 Cr+', label: 'Assets under management' },
    { value: '25+', label: 'HNI & NRI clients' },
  ],
  // Real client testimonials only (with their permission). Leave empty to hide the section.
  testimonials: [
    // { name: 'Client name', city: 'Khandwa', text: 'What they said…' },
  ],
  // Stock broking partner (needed for stocks – see the Stocks page)
  brokerPartner: {
    name: '', // e.g. the SEBI-registered broker you are an Authorised Person of
    accountOpenUrl: '',
    sebiRegNo: '',
  },
  grievance: {
    officer: 'Grievance Officer', // TODO: name of the person who handles complaints
    email: 'moneyplant.knw@gmail.com',
    phone: '+91 81201 63163',
  },
};

// Fund houses you are empanelled with (shown as a text strip on the home page).
export const AMC_PARTNERS = [
  'Aditya Birla Sun Life', 'Axis', 'Bajaj Finserv', 'Bandhan', 'Canara Robeco', 'DSP', 'Franklin Templeton', 'HDFC',
  'ICICI Prudential', 'Kotak', 'Mirae Asset', 'Motilal Oswal', 'Nippon India', 'Parag Parikh', 'SBI', 'Tata', 'UTI',
];

export const RISK_LINE =
  'Mutual Fund investments are subject to market risks, read all scheme related documents carefully.';

// Indicative trail commission we receive from AMCs, by category (% per year of the
// amount invested, already included in the scheme's expense ratio – NOT charged extra).
// TODO: update these from the AMC commission structures you receive each quarter.
export const COMMISSION_RANGES = [
  { match: /hybrid|balanced|arbitrage|asset allocation|equity savings/i, label: 'Hybrid funds', range: '0.20% – 1.20%' },
  { match: /index|etf|fund of funds|fof/i, label: 'Index funds & FoFs', range: '0.01% – 0.75%' },
  { match: /liquid|overnight|money market|ultra short|low duration/i, label: 'Liquid & short-term debt', range: '0.02% – 0.30%' },
  { match: /debt|gilt|bond|duration|credit|corporate|banking|psu|income/i, label: 'Other debt funds', range: '0.10% – 0.90%' },
  { match: /elss|equity|cap|thematic|sectoral|focused|value|contra|dividend yield/i, label: 'Equity funds', range: '0.50% – 1.25%' },
];

export function commissionFor(category = '') {
  return COMMISSION_RANGES.find((c) => c.match.test(category)) || { label: 'This category', range: 'as per AMC structure' };
}
