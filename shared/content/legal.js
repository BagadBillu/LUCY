// Legal and information pages. Written in simple words; have your lawyer or CA read them
// once before you go live. "site" holds the business details from the admin panel.
import { RISK_LINE } from '../site.js';

export const PRIVACY = (site) => ({
  title: 'Privacy Policy', updated: '29 December 2026',
  intro: [`This page explains what personal information ${site.name} collects on this website, why we need it, and what choices you have.`],
  sections: [
    ['What we collect', [
      '**When you contact us or use the goal planner:** your name, mobile number, email address and message.',
      '**When you open an account:** your name, email address, mobile number, PAN and a password. The password is stored only in a scrambled form that nobody can read, including us.',
      '**When you invest:** date of birth, address, occupation, income range, residential status, bank account and nominee, as the KYC rules and fund houses require, and a record of your orders.',
      '**For security:** your IP address, for a short time, to stop repeated sign-in attempts and spam.',
    ]],
    ['Cookies', [
      'We use one strictly necessary cookie, called **amp_session**. It keeps you signed in for up to 7 days and is removed when you sign out. Scripts on the page cannot read it.',
      'We do not use advertising, analytics or tracking cookies.',
      'Your browser may also store small settings for this site, such as your last calculator values. They stay on your device.',
    ]],
    ['How we use your information', [
      'To reply to you, open your investment account, carry out the transactions you ask for, send you information about them, and meet our legal duties. We do not sell your information, and we do not send marketing messages without your consent.',
    ]],
    ['Who receives it', [
      'Only those who are needed to carry out your request: the mutual fund and its registrar (such as CAMS or KFintech), the stock exchange platform (BSE StAR MF or NSE NMF II), KYC agencies, banks and payment systems, insurers when you ask us about insurance, and government authorities when the law requires it.',
      'The map on our contact page comes from Google, videos come from YouTube, and news pictures come from the publishers. When you open those parts, these companies can see your IP address.',
    ]],
    ['How long we keep it', [
      'Enquiries are kept as long as needed to help you. Account, KYC and transaction records are kept for the time required by the rules of SEBI, AMFI and the tax and anti-money-laundering laws, even if you close your account.',
    ]],
    ['Your choices', [
      `You can ask us to show you, correct or delete your personal information, or withdraw your consent, by writing to ${site.email}. If the law requires us to keep a record, we will tell you.`,
    ]],
    ['Questions or complaints', [`Write to ${site.email} or visit us at ${site.address}. The steps for complaints are on our Investor Grievance Redressal page.`]],
  ],
});

export const TERMS = (site) => ({
  title: 'Terms & Conditions', updated: '29 December 2026',
  intro: [`When you invest through ${site.name}, an AMFI-registered Mutual Fund Distributor (MFD), please understand the following terms.`],
  sections: [
    ['Our role', ['We are a mutual fund distributor. We help you with information, KYC, transactions and service. We are not a SEBI-registered investment adviser, portfolio manager or stock broker. The final decision to invest is always yours.']],
    ['Regular plans and commission', ['We offer only Regular plans of mutual funds. Fund houses pay us a trail commission for as long as you stay invested. It is part of the expense ratio of the Regular plan, so its NAV is lower than that of a Direct plan of the same scheme. We do not receive any upfront commission. The rates are on our Commission Disclosures page.', 'We do not charge you any fee for using this website or for placing an order.']],
    ['Net Asset Value (NAV)', ['The value of your units depends on the NAV, which changes with the market. For most schemes, a purchase gets the NAV of the same business day only if the money reaches the fund by 3:00 PM (1:30 PM for liquid and overnight funds, where the previous day’s NAV applies). Otherwise, the NAV of the next business day applies.']],
    ['Loads, stamp duty and tax', ['There is no entry load on mutual funds in India. A scheme may charge an exit load if you withdraw within a certain period; it is written in the scheme documents. A government stamp duty of 0.005% applies to every purchase and SIP instalment. Tax on your gains depends on the type of scheme, how long you held it, and your own tax position.']],
    ['KYC', ['You must complete Know Your Customer (KYC) before you invest, and give true and current information. Tell us when your address, mobile number, bank account, nominee or tax status changes.']],
    ['Payments and withdrawals', ['Pay only from a bank account in your own name. Money for mutual funds goes from your bank directly to the clearing corporation of the exchange or to the mutual fund. Never pay in cash, and never transfer money for an investment to a personal account of ours or of any employee. Withdrawals are paid only to your registered bank account.']],
    ['Your right to information', ['You have the right to receive the Scheme Information Document (SID), Statement of Additional Information (SAI), Key Information Memorandum (KIM) and your account statements. Please read them before you invest.']],
    ['Information on this website', ['NAVs come from AMFI. News, market prices and calculators are for general information. They may be late or contain errors, and they are not a recommendation. Before you act, check important figures with the fund house.']],
    ['Your account', ['Keep your password to yourself and sign out on shared devices. Tell us at once if you think somebody else has used your account.']],
    ['Law and disputes', ['These terms follow the laws of India. Disputes fall under the courts at Khandwa, Madhya Pradesh, without limiting your right to use SEBI’s complaint and dispute resolution systems.']],
  ],
  note: RISK_LINE,
});

export const RISKS = () => ({
  title: 'Risk Factors', heading: 'Risk Factors Associated with Mutual Fund Investments',
  intro: ['Investing through mutual funds involves certain risks, and investors are advised to read all scheme-related documents carefully. Some key risks include:'],
  sections: [
    ['Market Risk', ['The value of mutual fund investments may rise or fall due to changes in overall market conditions.']],
    ['Liquidity Risk', ['Some securities held by mutual funds may not be easily traded in the market, which can affect timely redemptions.']],
    ['Credit Risk', ['In debt-oriented funds, there is a risk that the issuer of a bond or instrument may default in payment of interest or principal.']],
    ['Interest Rate Risk', ['Debt fund values are sensitive to interest rate changes. Rising interest rates may reduce their value.']],
    ['Inflation Risk', ['Over time, inflation may reduce the real value of your investment returns.']],
    ['Managerial Risk', ['Fund performance depends on the decisions of the fund manager. Incorrect calls or strategy may lead to underperformance.']],
    ['Scheme-Specific Risks', ['Each mutual fund scheme carries its own risks. Read the Scheme Information Document (SID) and check the risk-o-meter before investing.']],
  ],
  note: `${RISK_LINE} Past performance is not indicative of future results. As a Mutual Fund Distributor (MFD), we do not provide investment advice as a SEBI-registered adviser does. Consider your risk tolerance, and speak to a SEBI-registered investment adviser if you need advice.`,
});

export const IMPORTANT_LINKS = [
  ['Association of Mutual Funds in India (AMFI)', 'Information on mutual funds, including NAVs, fund performance, and investor education.', [['AMFI Website', 'https://www.amfiindia.com/']]],
  ['Securities and Exchange Board of India (SEBI)', 'The regulator of the securities markets in India, with guidelines, circulars, and investor protection information.', [['SEBI Website', 'https://www.sebi.gov.in/']]],
  ['SEBI Investor Education', 'Free learning material and tools for investors.', [['investor.sebi.gov.in', 'https://investor.sebi.gov.in/']]],
  ['Registrar and Transfer Agents (RTAs)', 'They keep the records of mutual fund investors for the fund houses.', [['CAMS', 'https://www.camsonline.com/'], ['KFintech', 'https://mfs.kfintech.com/']]],
  ['MF Central', 'See and service all your mutual funds in one place.', [['mfcentral.com', 'https://www.mfcentral.com/']]],
  ['Depositories', 'They hold shares, bonds and other securities in electronic form.', [['CDSL', 'https://www.cdslindia.com/'], ['NSDL', 'https://nsdl.co.in/']]],
];

export const USEFUL_LINKS = [
  ['Online KYC', 'https://www.camsonline.com/Investors/Transactions/KYC/Paper-less-KYC', 'id-card'],
  ['IRDAI', 'https://irdai.gov.in/', 'umbrella'],
  ['Link Aadhaar Status', 'https://eportal.incometax.gov.in/iec/foservices/#/pre-login/link-aadhaar-status', 'link'],
  ['Download Aadhaar', 'https://myaadhaar.uidai.gov.in/genricDownloadAadhaar', 'download'],
  ['KFintech (KARVY)', 'https://mfs.kfintech.com/', 'building'],
  ['SEBI', 'https://www.sebi.gov.in/', 'landmark'],
  ['AMFI', 'https://www.amfiindia.com/', 'badge-check'],
  ['CAMS', 'https://www.camsonline.com/', 'building'],
  ['BSE', 'https://www.bseindia.com/', 'line-chart'],
  ['NSE', 'https://www.nseindia.com/', 'bar-chart'],
  ['Check Your KYC', 'https://www.cvlkra.com/', 'user-check'],
];

// Official documents the rules ask us to link to.
export const DOCUMENTS = {
  schemeDocuments: 'https://www.sebi.gov.in/filings/mutual-funds.html',
  codeOfConduct: '/files/amfi-code-of-conduct.pdf',
  sebiCirculars: 'https://www.sebi.gov.in/sebiweb/home/HomeAction.do?doListingAll=yes&search=Mutual+Funds',
};
export const COMPLAINT_LINKS = {
  scores: 'https://scores.sebi.gov.in/', odr: 'https://smartodr.in/', amfi: 'https://www.amfiindia.com/', insurance: 'https://bimabharosa.irdai.gov.in/',
};
