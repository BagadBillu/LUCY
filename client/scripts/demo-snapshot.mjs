// Builds client/src/demo/snapshot.json: a fund-data snapshot so the single-file
// demo works even where the browser can't reach the live fund data service.
// Run: node client/scripts/demo-snapshot.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'https://api.mfapi.in/mf';
const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, '../src/demo/snapshot.json');

const CATEGORIES = {
  'Flexi Cap': { name: /flexi ?cap/, cat: /flexi cap/i },
  'Large Cap': { name: /large ?cap|bluechip|blue chip|top 100|top 200/, cat: /- large cap fund/i },
  'Mid Cap': { name: /mid ?cap|emerging/, cat: /- mid cap fund/i },
  'Small Cap': { name: /small ?cap|emerging/, cat: /small cap fund/i },
  ELSS: { name: /elss|tax ?saver|long term equity|tax ?plan|tax relief|tax advantage/, cat: /elss/i },
  'Large & Mid Cap': { name: /large ?(&|and) ?mid|equity opportunit|emerging bluechip|core equity/, cat: /large & mid cap/i },
  'Multi Cap': { name: /multi ?cap/, cat: /multi cap/i },
  'Balanced Advantage': { name: /balanced advantage|dynamic asset|dynamic equity|dynamic allocation/, cat: /dynamic asset allocation|balanced advantage/i },
  'Aggressive Hybrid': { name: /hybrid|equity ?& ?debt|equity and debt|balanced/, cat: /aggressive hybrid/i },
  'Nifty 50 Index': { name: /nifty 50 index|nifty index/, cat: /index/i },
  Liquid: { name: /liquid/, cat: /liquid fund/i },
  'Short Duration': { name: /short (term|duration)/, cat: /short duration/i },
};

const toDate = (s) => { const [d, m, y] = s.split('-').map(Number); return new Date(y, m - 1, d); };
function trailing(data, years) {
  const target = toDate(data[0].date);
  target.setMonth(target.getMonth() - Math.round(years * 12));
  const past = data.find((x) => toDate(x.date) <= target);
  if (!past) return null;
  const r = Number(data[0].nav) / Number(past.nav);
  return years >= 1 ? (Math.pow(r, 1 / years) - 1) * 100 : (r - 1) * 100;
}
const isRegGrowth = (lc) => /regular|\breg\b/.test(lc) && /growth/.test(lc) && !/idcw|dividend|bonus|segregated|direct/.test(lc);

const get = async (url) => (await fetch(url, { signal: AbortSignal.timeout(60000) })).json();
const details = new Map();
async function detail(code) {
  if (!details.has(code)) details.set(code, await get(`${BASE}/${code}`).catch(() => null));
  return details.get(code);
}

const all = (await get(BASE)).filter((x) => x.isinGrowth || x.isinDivReinvestment);
const index = all.filter((x) => isRegGrowth(x.schemeName.toLowerCase())).map((x) => [x.schemeCode, x.schemeName]);

const top = {};
const keep = new Set([122640]);
for (const [cat, def] of Object.entries(CATEGORIES)) {
  const cands = all.filter((f) => { const lc = f.schemeName.toLowerCase(); return def.name.test(lc) && isRegGrowth(lc); }).slice(0, 120);
  const rows = [];
  for (let i = 0; i < cands.length; i += 10) {
    const got = await Promise.all(cands.slice(i, i + 10).map(async (f) => {
      const d = await detail(f.schemeCode);
      const data = d?.data || [];
      if (!data[0] || Date.now() - toDate(data[0].date).getTime() > 15 * 86400000) return null;
      if (def.cat && !def.cat.test(d.meta?.scheme_category || '')) return null;
      return { schemeCode: f.schemeCode, schemeName: f.schemeName, fundHouse: d.meta?.fund_house, category: d.meta?.scheme_category,
        nav: Number(data[0].nav), navDate: data[0].date, r1: trailing(data, 1), r3: trailing(data, 3), r5: trailing(data, 5) };
    }));
    rows.push(...got.filter(Boolean));
  }
  rows.sort((a, b) => (b.r3 ?? -999) - (a.r3 ?? -999) || (b.r1 ?? -999) - (a.r1 ?? -999));
  top[cat] = rows.slice(0, 15);
  rows.slice(0, 4).forEach((r) => keep.add(r.schemeCode));
  console.log(cat, rows.length);
}

// NAV history: daily for the last ~2 weeks, weekly after that, 5 years max.
const navs = {};
for (const code of keep) {
  const d = await detail(code);
  if (!d?.data?.length) continue;
  const series = d.data.slice(0, 1300).filter((_, i) => i < 10 || i % 5 === 0).map((x) => [x.date, x.nav]);
  navs[code] = { meta: d.meta, data: series };
}

const snap = { asOf: new Date().toISOString().slice(0, 10), index, top, navs };
fs.writeFileSync(OUT, JSON.stringify(snap));
console.log('index', index.length, 'navs', Object.keys(navs).length, 'bytes', fs.statSync(OUT).size);
