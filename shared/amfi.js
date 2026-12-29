// Turns AMFI's official files into one clean list of funds this distributor may sell.
//
//   NAVAll.txt        latest NAV of every scheme (names sometimes miss the plan)
//   Scheme data CSV   full scheme names, minimum amount and launch date
//   NAV history       NAVs around 1, 3 and 5 years ago (for returns)
//
// A distributor may sell REGULAR plans only, so a fund is listed only when its plan is
// certain. If either file says "Direct", or neither says "Regular", it is left out.
import { fromAmfiDate, addYears, addDays } from './dates.js';

// ── Files ────────────────────────────────────────────────────────────────
export function parseNavAll(text) {
  const out = [];
  let category = '';
  let amc = '';
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const p = line.split(';').map((x) => x.trim());
    if (/^\d+$/.test(p[0]) && (p.length === 8 || p.length === 6)) {
      // 8 columns today; the older 6-column layout had no Plan/Option columns.
      const [code, isin1, isin2, name] = p;
      const [plan, option, nav, date] = p.length === 8 ? p.slice(4) : ['', '', p[4], p[5]];
      out.push({ code, isins: [isin1, isin2].filter((x) => /^INF[A-Z0-9]{9}$/.test(x)), name, plan, option, nav: Number(nav), date: fromAmfiDate(date), category, amc });
    } else if (p.length === 1) {
      if (/Schemes?\s*\(/.test(line)) category = line;
      else amc = line;
    }
  }
  return out;
}

// Small CSV reader that understands "quoted, cells".
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

export function parseSchemeMaster(text) {
  const [head = [], ...rows] = parseCsv(text);
  const col = (re) => head.findIndex((h) => re.test(h));
  const at = { code: col(/^code$/i), navName: col(/nav name/i), min: col(/minimum/i), launch: col(/launch/i), type: col(/scheme type/i) };
  const map = new Map();
  if (at.code < 0 || at.navName < 0) return map;
  for (const r of rows) {
    if (!/^\d+$/.test(r[at.code] || '')) continue;
    map.set(r[at.code], { navName: (r[at.navName] || '').trim(), minAmount: parseMinAmount(r[at.min]), launchDate: fromAmfiDate(r[at.launch]), type: (r[at.type] || '').trim() });
  }
  return map;
}

// "Rs. 5,000/- and in multiples of Re. 1/-" -> 5000. Null when the text is unclear
// (for example different amounts for different plans).
export function parseMinAmount(value) {
  const t = String(value || '').replace(/,(?=\d)/g, '');
  if (/crore|lakh|lac\b|institutional|retail/i.test(t)) return null;
  const beforeMultiples = t.split(/multiple|thereafter/i)[0];
  const nums = (beforeMultiples.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter((n) => n >= 10 && n <= 100000);
  return nums.length && new Set(nums).size === 1 ? nums[0] : null;
}

// NAV history download: Map(code -> [{date, nav}] oldest first)
export function parseNavHistory(text) {
  const map = new Map();
  for (const line of String(text).split(/\r?\n/)) {
    const p = line.split(';');
    if (p.length < 6 || !/^\d+$/.test(p[0])) continue;
    const nav = Number(p[p.length - 2]);
    const date = fromAmfiDate(p[p.length - 1]);
    if (!(nav > 0) || !date) continue;
    if (!map.has(p[0])) map.set(p[0], []);
    map.get(p[0]).push({ date, nav });
  }
  for (const list of map.values()) list.sort((a, b) => (a.date < b.date ? -1 : 1));
  return map;
}

// ── Plan and option ──────────────────────────────────────────────────────
const NOT_FOR_SALE = /unclaimed|segregat(?!ed portfolios?\s*[-)]|ed portfolios?\s*-?\s*\d)|\bsg ?\d\b|investor education|discontinued|institution|retail|super\b|premium|bonus|principal units|wholesale|provident|\bpf\b|trust|eco plan|\bplan [a-d]\b|defunct|matured/i;

export function classify(row, master) {
  const full = master?.navName || '';
  // Plan wording is read from the part after the scheme's own name, because a few
  // schemes contain words such as "Growth" or "Regular" in the name itself.
  const tail = full.toLowerCase().startsWith(row.name.toLowerCase()) ? full.slice(row.name.length) : full;
  const says = `${row.plan} | ${row.option} | ${tail}`;

  const planWords = `${row.plan} | ${tail}`;
  const direct = /\bdirect\b/i.test(planWords.replace(/option-\s*direct/i, ''));
  const regular = /\bregular\b|\breg\b/i.test(planWords);
  const plan = direct && regular ? (row.plan === 'Regular Plan' && !/direct plan/i.test(tail) && !/-\s*direct\b/i.test(tail) ? 'Regular' : 'Unclear') : direct ? 'Direct' : regular ? 'Regular' : 'Unclear';

  const idcw = /idcw|dividend|income distribution|payout|reinvest/i.test(says);
  const growth = /growth|cumulative/i.test(`${row.option} | ${tail}`);
  const option = idcw ? 'IDCW' : growth ? 'Growth' : 'Unclear';
  return { plan, option, special: NOT_FOR_SALE.test(`${row.name} | ${says}`) };
}

// ── Categories ───────────────────────────────────────────────────────────
// AMFI currently uses two sets of names side by side (the 2017 SEBI names and the
// 2026 names), so both are mapped to the single label shown on the website.
// [group, key, label, pattern on the text inside the brackets]
const CATEGORY_RULES = [
  ['Equity', 'large-mid-cap', 'Large & Mid Cap Fund', /large\s*(&|and)\s*mid/i],
  ['Equity', 'flexi-cap', 'Flexi Cap Fund', /flexi cap/i],
  ['Equity', 'large-cap', 'Large Cap Fund', /large cap/i],
  ['Equity', 'mid-cap', 'Mid Cap Fund', /mid cap/i],
  ['Equity', 'small-cap', 'Small Cap Fund', /small cap/i],
  ['Equity', 'multi-cap', 'Multi Cap Fund', /multi cap/i],
  ['Equity', 'elss', 'ELSS Tax Saver Fund', /elss/i],
  ['Equity', 'focused', 'Focused Fund', /focused/i],
  ['Equity', 'value', 'Value Fund', /value fund/i],
  ['Equity', 'contra', 'Contra Fund', /contra/i],
  ['Equity', 'dividend-yield', 'Dividend Yield Fund', /dividend yield/i],
  ['Equity', 'sectoral-thematic', 'Sectoral/ Thematic Fund', /^equity.*(sectoral|thematic)/i],
  ['Debt', 'overnight', 'Overnight Fund', /overnight/i],
  ['Debt', 'liquid', 'Liquid Fund', /liquid/i],
  ['Debt', 'low-duration', 'Low Duration Fund', /low duration|ultra short to short/i],
  ['Debt', 'ultra-short', 'Ultra Short Duration Fund', /ultra short/i],
  ['Debt', 'money-market', 'Money Market Fund', /money market/i],
  ['Debt', 'medium-to-long', 'Medium to Long Duration Fund', /medium to long/i],
  ['Debt', 'short-duration', 'Short Duration Fund', /short (duration|term)/i],
  ['Debt', 'medium-duration', 'Medium Duration Fund', /medium (duration|term)/i],
  ['Debt', 'long-duration', 'Long Duration Fund', /long (duration|term)/i],
  ['Debt', 'dynamic-bond', 'Dynamic Bond Fund', /dynamic (bond|term)/i],
  ['Debt', 'corporate-bond', 'Corporate Bond Fund', /corporate bond/i],
  ['Debt', 'credit-risk', 'Credit Risk Fund', /credit risk/i],
  ['Debt', 'banking-psu', 'Banking and PSU Debt Fund', /banking and psu/i],
  ['Debt', 'gilt-10yr', 'Gilt Fund with 10 Year Constant Duration', /10.?year/i],
  ['Debt', 'gilt', 'Gilt Fund', /gilt/i],
  ['Debt', 'floater', 'Floater Fund', /float/i],
  ['Debt', 'sectoral-debt', 'Sectoral Debt Fund', /^income\/debt.*sectoral/i],
  ['Hybrid', 'aggressive-hybrid', 'Aggressive Hybrid Fund', /aggressive hybrid/i],
  ['Hybrid', 'balanced-hybrid', 'Balanced Hybrid Fund', /balanced hybrid/i],
  ['Hybrid', 'conservative-hybrid', 'Conservative Hybrid Fund', /conservative hybrid/i],
  ['Hybrid', 'balanced-advantage', 'Balanced Advantage Fund', /balanced advantage|dynamic asset/i],
  ['Hybrid', 'multi-asset', 'Multi Asset Allocation Fund', /multi asset/i],
  ['Hybrid', 'arbitrage', 'Arbitrage Fund', /arbitrage/i],
  ['Hybrid', 'equity-savings', 'Equity Savings Fund', /equity savings/i],
  ['Sol Oriented', 'childrens', "Children's Fund", /child/i],
  ['Sol Oriented', 'retirement', 'Retirement Fund', /retirement/i],
  ['Sol Oriented', 'life-cycle', 'Life Cycle Fund', /life cycle/i],
  ['Others', 'index', 'Index Fund', /index fund/i],
  ['Others', 'fof-overseas', 'FoF Overseas', /overseas/i],
  ['Others', 'fof-domestic', 'FoF Domestic', /fof domestic|fund of funds/i],
];
export const GROUPS = ['Equity', 'Debt', 'Hybrid', 'Sol Oriented', 'Others'];
export const CATEGORIES = CATEGORY_RULES.map(([group, key, label]) => ({ group, key, label }));
export const categoryByKey = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));

export function mapCategory(raw) {
  const m = /^(.*?)\s*Schemes?\s*\((.*)\)\s*$/i.exec(raw || '');
  if (!m || !/^open/i.test(m[1])) return null; // close-ended and interval funds cannot be bought any day
  const inside = m[2];
  if (/etf|exchange traded/i.test(inside)) return null; // ETFs trade on the stock exchange
  const rule = CATEGORY_RULES.find(([group, , , re]) => {
    if (/^index funds?\b|- index funds?$/i.test(inside)) return group === 'Others' && re.test('index fund');
    return re.test(inside);
  });
  return rule ? categoryByKey[rule[1]] : null;
}

// ── Names ────────────────────────────────────────────────────────────────
const KEEP = new Set(['BNP', 'ICICI', 'HDFC', 'SBI', 'UTI', 'LIC', 'MF', 'HSBC', 'DSP', 'PGIM', 'ELSS', 'PSU', 'BSE', 'NSE', 'IT', 'ITI', 'JM', 'FOF', 'IDBI', 'IDFC', 'IIFL', 'ONE', 'ESG', 'MNC', 'US', 'USA', 'REIT', 'PPFAS', 'TRUSTMF', 'NASDAQ', 'S&P', 'G-SEC', 'SDL', 'CRISIL', 'AAA', 'ETF', 'EV', 'II', 'III', 'IV', 'V', 'IBX', 'MSCI', 'NYSE', 'FANG+', 'TRI', 'WOC', 'QUANT']);
export function tidyName(name) {
  const cleaned = name
    .replace(/\((?=[^)]*segregat)[^)]*\)/gi, '') // "(no. of segregated portfolios - 3)"
    .replace(/\s*\((?:formerly|erstwhile|an open|earlier)[^)]*\)/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*-\s*$/, '')
    .trim();
  const words = cleaned.split(' ');
  const shouting = words.filter((w) => /^[A-Z&]{4,}$/.test(w) && !KEEP.has(w)).length;
  if (!shouting) return cleaned;
  return words.map((w, i) => {
    if (!/^[A-Z&'()-]{2,}$/.test(w) || KEEP.has(w)) return w;
    const low = w.toLowerCase();
    return i > 0 && ['and', 'of', 'to', 'the', 'in', 'with'].includes(low) ? low : low.replace(/(^|[-(])([a-z])/g, (m) => m.toUpperCase());
  }).join(' ');
}
export const tidyAmc = (amc) => amc.replace(/\s*Mutual Fund\s*$/i, '').trim();

// ── Fund list ────────────────────────────────────────────────────────────
const STALE_AFTER_DAYS = 10;

export function buildFundList(navRows, master = new Map()) {
  const latest = navRows.reduce((d, r) => (r.date && r.date > d ? r.date : d), '');
  const cutoff = latest && addDays(latest, -STALE_AFTER_DAYS);
  const funds = new Map();
  for (const r of navRows) {
    const cat = mapCategory(r.category);
    if (!cat || !r.date || r.date < cutoff || !(r.nav > 0)) continue;
    const m = master.get(r.code);
    const { plan, option, special } = classify(r, m);
    if (plan !== 'Regular' || option !== 'Growth' || special) continue;
    const fund = { code: r.code, name: tidyName(r.name), amc: tidyAmc(r.amc), cat: cat.key, nav: r.nav, date: r.date, isin: r.isins[0] || '', min: m?.minAmount ?? null, launch: m?.launchDate ?? null };
    // The same scheme can appear twice (an old and a current series). Keep the one with
    // an ISIN and the lower scheme code, which is the original, still-open series.
    const key = `${fund.amc}|${fund.name}|${cat.key}`.toLowerCase();
    const other = funds.get(key);
    if (!other || (!!fund.isin && !other.isin) || (!!fund.isin === !!other.isin && Number(fund.code) < Number(other.code))) funds.set(key, fund);
  }
  return { asOf: latest, funds: [...funds.values()].sort((a, b) => a.name.localeCompare(b.name)) };
}

// ── Returns ──────────────────────────────────────────────────────────────
// Return to the fund's latest NAV from its NAV on the same date N years ago (or the last
// working day before it), as a yearly compounded rate. Null when the fund is younger.
export function trailingReturn(latest, history, years) {
  if (!latest || !(latest.nav > 0) || !history?.length) return null;
  const target = addYears(latest.date, -years);
  let base = null;
  for (const p of history) {
    if (p.date > target) break;
    base = p;
  }
  if (!base || base.date < addDays(target, -10) || !(base.nav > 0)) return null;
  const growth = latest.nav / base.nav;
  // Unit splits or face-value changes look like a fall/rise no fund could have. Show
  // nothing rather than a wrong figure.
  if (growth > Math.pow(4, years) || growth < Math.pow(0.2, years)) return null;
  return Math.round((Math.pow(growth, 1 / years) - 1) * 10000) / 100;
}

export function addReturns(funds, historyByYears) {
  return funds.map((f) => {
    const r = {};
    for (const [years, map] of Object.entries(historyByYears)) r[`r${years}`] = trailingReturn(f, map?.get(f.code), Number(years));
    return { ...f, ...r };
  });
}
