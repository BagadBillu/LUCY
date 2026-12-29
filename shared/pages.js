// Title and description of every page (browser tab, Google and WhatsApp previews), and
// the list of addresses that exist. The browser and the server both use it.
import { SERVICES } from './content/services.js';
import { CALCULATORS, calculatorByPath } from './content/calculators.js';
import { CATEGORIES } from './amfi.js';

const BRAND = 'Alpha Moneyplant';
const HOME = { title: `${BRAND} – Mutual Fund Distributor in Khandwa`, description: `${BRAND} is an AMFI-registered Mutual Fund Distributor in Khandwa, Indore and Burhanpur, offering SIPs, mutual funds, PMS, AIFs, insurance and more.` };

const PAGES = {
  '/': HOME,
  '/about-us': ['About Us', 'Learn about our mission, values, and the people helping you build long-term financial confidence since 2003.'],
  '/services': ['Our Services', 'Mutual funds, PMS, SIF, AIF, insurance, bonds, corporate FDs, child education planning and NPS in one place.'],
  '/tools/calculators': ['Financial Calculators', 'Free SIP, step-up, lumpsum, crorepati, SWP, STP, EMI, tax, retirement, education and goal planning calculators.'],
  '/tools/financial-health': ['Check Your Financial Health', 'Answer ten simple yes or no questions and see how prepared you are for emergencies, goals and retirement.'],
  '/tools/risk-profile': ['Risk Profile', 'Ten quick questions to find out how much investment risk suits you.'],
  '/tools/useful-links': ['Useful Links', 'Online KYC, Aadhaar, SEBI, AMFI, IRDAI, CAMS, KFintech, BSE and NSE in one place.'],
  '/tools/pay-premium-online': ['Pay Premium Online', 'Links to pay your health, life and general insurance premium on the insurer’s own website.'],
  '/tools/top-funds': ['Top Funds', 'Fund lists worked out from official NAVs by a clear rule, the same for every fund house.'],
  '/performance/fund-performance': ['Fund Performance', 'NAV and 1, 3 and 5-year returns of mutual funds in every SEBI category, from official AMFI data.'],
  '/news': ['Financial News', 'The latest IPO, market and personal finance news.'],
  '/blogs': ['Blogs', 'Simple articles on mutual funds, insurance, goals and financial planning.'],
  '/gallery': ['Gallery', 'Photos and videos from Alpha Moneyplant.'],
  '/contact-us': ['Contact Us', 'Call, WhatsApp, email or visit our office at Landmark One, Mansingka Chouraha, Khandwa.'],
  '/app': ['Get the App', 'Download the Alpha Moneyplant app for Android or iPhone.'],
  '/teams': ['Our Team', 'Meet the people behind Alpha Moneyplant.'],
  '/privacy-policy': ['Privacy Policy', 'How we collect, use and protect your personal information.'],
  '/commission-disclosures': ['Commission Disclosures', 'The commission we earn from fund houses, by type of scheme.'],
  '/risk-factors': ['Risk Factors', 'The risks of investing in mutual funds, explained simply.'],
  '/terms-conditions': ['Terms & Conditions', 'The terms for using this website and investing through us.'],
  '/investor-grievance-redressal': ['Investor Grievance Redressal', 'How to raise a complaint with us and what to do if it is not resolved.'],
  '/important-links': ['Important Links', 'Links to AMFI, SEBI, registrars and depositories.'],
  '/login': ['Login', 'Sign in to your account.'],
  '/registration': ['Open an Account', 'Register with Alpha Moneyplant in two short steps.'],
};
const PRIVATE = { '/dashboard': 'My Portfolio', '/invest': 'Invest', '/profile': 'My Profile', '/admin': 'Admin Panel', '/setup': 'First-time Setup', '/forgot-password': 'Forgot Password', '/reset-password': 'Reset Password', '/stocks': 'Stocks' };

const out = (title, description, extra) => ({ title: title.includes(BRAND) ? title : `${title} | ${BRAND}`, description, found: true, ...extra });

export function pageFor(address, { posts = [], fund } = {}) {
  let path = address.replace(/\/+$/, '') || '/';
  try { path = decodeURI(path); } catch { /* keep as it is */ }
  if (path === '/') return out(HOME.title, HOME.description);
  if (Object.hasOwn(PAGES, path)) return out(...PAGES[path]);
  if (Object.hasOwn(PRIVATE, path)) return out(PRIVATE[path], HOME.description, { private: true });
  if (/^\/pay\/[A-Za-z0-9_]+$/.test(path)) return out('Payment', HOME.description, { private: true });
  const service = SERVICES.find((s) => path === `/${s.slug}`);
  if (service) return out(service.title || service.name, service.meta, { image: `/images/service-${service.image}.webp` });
  if (Object.hasOwn(calculatorByPath, path)) return out(calculatorByPath[path].title, calculatorByPath[path].text);
  const cat = CATEGORIES.find((c) => path === `/performance/fund-performance/${c.key}`);
  if (cat) return out(`${cat.label} – NAV and Returns`, `NAV and 1, 3 and 5-year returns of every ${cat.label} Regular plan, from official AMFI data.`);
  if (/^\/mutual-funds\/\d+$/.test(path)) return fund ? out(fund.name, `${fund.name}: latest NAV, returns, charges and commission. Invest by SIP or lumpsum.`) : { ...out('Fund not found', HOME.description), found: false };
  const post = posts.find((p) => path === `/${p.slug}`);
  if (post) return out(post.title, post.summary, { image: post.image });
  return { ...out('Page not found', HOME.description), found: false };
}

export const sitemapPaths = () => [
  ...Object.keys(PAGES).filter((p) => p !== '/login'),
  ...SERVICES.map((s) => `/${s.slug}`),
  ...CALCULATORS.map((c) => c.path).filter((p) => !Object.hasOwn(PAGES, p)),
  ...CATEGORIES.map((c) => `/performance/fund-performance/${c.key}`),
];
