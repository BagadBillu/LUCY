// Fund lists, fund details, news and the market ticker.
import { CATEGORIES, GROUPS, categoryByKey } from '../amfi.js';
import { buildIndex, searchFunds } from '../search.js';
import { fundStats, forChart } from '../nav.js';
import { commissionFor } from '../site.js';
import { cutOff } from './investing.js';
import { fail } from './core.js';
import { text } from '../validate.js';

const SORTS = { name: (f) => f.name.toLowerCase(), nav: (f) => f.nav, r1: (f) => f.r1, r3: (f) => f.r3, r5: (f) => f.r5 };

// Sorts by a column; funds without a figure always go last, whichever way it is sorted.
export function sortFunds(list, by = 'name', dir) {
  const get = Object.hasOwn(SORTS, by) ? SORTS[by] : SORTS.name;
  const down = dir ? dir === 'desc' : by !== 'name';
  return [...list].sort((a, b) => {
    const [x, y] = [get(a), get(b)];
    if (x == null || y == null) return (x == null) - (y == null) || a.name.localeCompare(b.name);
    const c = x < y ? -1 : x > y ? 1 : 0;
    return (down ? -c : c) || a.name.localeCompare(b.name);
  });
}

// The rules behind the "Top Funds" lists. Each list is worked out from official NAVs, by
// the same rule for every fund house, and the rule is printed on the page.
export const TOP_LISTS = {
  'fd-alternatives': { label: 'FD Alternatives', categories: ['banking-psu', 'corporate-bond', 'short-duration', 'money-market'], sort: 'r3', rule: 'Banking & PSU, corporate bond, short duration and money market funds with the highest 3-year return.', note: 'These are not bank deposits: returns are not guaranteed and there is no deposit insurance.' },
  retirement: { label: 'Retirement Funds', categories: ['retirement'], sort: 'r3', rule: 'Retirement funds (5-year lock-in or until retirement age) with the highest 3-year return.' },
  sip: { label: 'SIP Funds', categories: ['flexi-cap', 'large-mid-cap', 'multi-cap', 'mid-cap', 'large-cap'], sort: 'r5', rule: 'Large cap, large & mid cap, flexi cap, multi cap and mid cap funds with the highest 5-year return.' },
};
const HOME_TABS = [
  // Sector and theme funds are left out: they depend on one part of the market.
  { key: 'equity', label: 'Equity Funds', match: (c) => c.group === 'Equity' && c.key !== 'sectoral-thematic' },
  { key: 'debt', label: 'Debt Funds', match: (c) => c.group === 'Debt' && !['liquid', 'overnight'].includes(c.key) },
  { key: 'hybrid', label: 'Hybrid Funds', match: (c) => c.group === 'Hybrid' },
  { key: 'solution', label: 'Sol Oriented', match: (c) => c.group === 'Sol Oriented' },
  { key: 'liquid', label: 'Liquid Funds', match: (c) => c.key === 'liquid' },
];

export function marketRoutes(ctx, on) {
  let index = null;
  let indexed = null;
  const all = () => ctx.funds.list();
  const label = (k) => categoryByKey[k]?.label || '';
  const searchIndex = () => {
    if (indexed !== all()) { indexed = all(); index = buildIndex(indexed, label); }
    return index;
  };

  on('GET', '/funds', ({ query }) => {
    const { q = '', category = '', group = '', sort, dir } = query;
    let rows = all();
    const words = text(q, 80);
    if (words) rows = searchFunds(searchIndex(), words, 300);
    if (category) rows = rows.filter((f) => f.cat === category);
    if (group) rows = rows.filter((f) => categoryByKey[f.cat]?.group === group);
    if (sort || !words) rows = sortFunds(rows, sort, dir);
    const size = Math.min(Math.max(Number(query.size) || 25, 1), 100);
    const pages = Math.max(Math.ceil(rows.length / size), 1);
    const page = Math.min(Math.max(Number(query.page) || 1, 1), pages);
    return { asOf: ctx.funds.asOf(), source: ctx.funds.source?.(), total: rows.length, page, pages, funds: rows.slice((page - 1) * size, page * size) };
  });

  on('GET', '/funds/categories', () => {
    const count = {};
    for (const f of all()) count[f.cat] = (count[f.cat] || 0) + 1;
    return { asOf: ctx.funds.asOf(), groups: GROUPS.map((g) => ({ group: g, categories: CATEGORIES.filter((c) => c.group === g && count[c.key]).map((c) => ({ ...c, count: count[c.key] })) })) };
  });

  on('GET', '/funds/home', () => ({
    asOf: ctx.funds.asOf(),
    tabs: HOME_TABS.map((t) => ({ key: t.key, label: t.label, funds: sortFunds(all().filter((f) => f.r5 != null && t.match(categoryByKey[f.cat] || {})), 'r5').slice(0, 5) })),
  }));

  on('GET', '/funds/top', ({ query }) => {
    const key = Object.hasOwn(TOP_LISTS, query.list || '') ? query.list : 'fd-alternatives';
    const t = TOP_LISTS[key];
    const years = t.sort === 'r5' ? 5 : 3;
    const funds = sortFunds(all().filter((f) => t.categories.includes(f.cat) && f[t.sort] != null), t.sort).slice(0, 10);
    return { asOf: ctx.funds.asOf(), list: key, label: t.label, rule: `${t.rule} Funds younger than ${years} years are left out.`, note: t.note || '', lists: Object.entries(TOP_LISTS).map(([k, x]) => ({ key: k, label: x.label })), funds };
  });

  on('GET', '/funds/:code', async ({ params }) => {
    const fund = ctx.funds.get(params.code) || fail(404, 'We do not list this fund. Only open-ended Regular plans can be bought here.');
    const cat = categoryByKey[fund.cat];
    // The price chart comes from a second service. If it is down the page still works.
    const history = await ctx.funds.history(params.code).catch(() => []);
    const [name, first, later] = commissionFor(fund.cat);
    return { fund, category: cat, stats: history.length > 1 ? fundStats(history) : null, chart: forChart(history), commission: { name, first, later }, cutOff: cutOff(fund.cat) };
  });

  on('GET', '/news', async () => (ctx.news ? ctx.news() : { tabs: [], at: null }));
  on('GET', '/ticker', async () => (ctx.ticker ? ctx.ticker() : { items: [], at: null }));
}
