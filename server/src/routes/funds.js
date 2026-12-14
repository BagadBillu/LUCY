// Fund data comes from the free public mfapi.in service (AMFI NAV data).
import { Router } from 'express';

const BASE = 'https://api.mfapi.in/mf';
const TTL = 6 * 60 * 60 * 1000;
const cache = new Map();

async function cached(url) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < TTL) return hit.data;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Fund data service returned ${res.status}`);
  const data = await res.json();
  // keep ~7 years of daily NAVs per scheme to bound memory
  if (Array.isArray(data?.data)) data.data = data.data.slice(0, 1900);
  cache.set(url, { at: Date.now(), data });
  if (cache.size > 400) cache.delete(cache.keys().next().value);
  return data;
}

// Full scheme list (~38k entries incl. closed schemes), refreshed daily.
// mfapi's own search returns at most 15 results, so we search locally instead.
let allList = { at: 0, data: null, pending: null };
async function allSchemes() {
  if (allList.data && Date.now() - allList.at < 24 * 60 * 60 * 1000) return allList.data;
  if (!allList.pending) {
    allList.pending = fetch(BASE, { signal: AbortSignal.timeout(60000) })
      .then((r) => {
        if (!r.ok) throw new Error(`Fund list service returned ${r.status}`);
        return r.json();
      })
      .then((list) => {
        // Schemes with an ISIN are the ones still alive; drop closed legacy schemes.
        const data = list
          .filter((x) => x.isinGrowth || x.isinDivReinvestment)
          .map((x) => ({ schemeCode: x.schemeCode, schemeName: x.schemeName, lc: x.schemeName.toLowerCase() }));
        allList = { at: Date.now(), data, pending: null };
        return data;
      })
      .catch((e) => {
        allList.pending = null;
        throw e;
      });
  }
  return allList.pending;
}

const norm = (q) => q.toLowerCase().replace(/[^a-z0-9& ]/g, ' ').split(/\s+/).filter(Boolean);

async function searchSchemes(q, limit = 60) {
  const words = norm(q);
  const list = await allSchemes();
  return list
    .filter((x) => words.every((w) => x.lc.includes(w)))
    .slice(0, limit)
    .map(({ schemeCode, schemeName }) => ({ schemeCode, schemeName }));
}

export async function latestNav(code) {
  const d = await cached(`${BASE}/${encodeURIComponent(code)}`);
  const last = d?.data?.[0];
  return last ? { nav: Number(last.nav), date: last.date, name: d.meta?.scheme_name } : null;
}

const router = Router();

router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.json([]);
    res.json(await searchSchemes(q, 250));
  } catch (e) {
    next(e);
  }
});

// "Top funds" for a category: searches schemes by name, keeps Regular-Growth plans,
// and ranks them by trailing returns computed from NAV history.
const topCache = new Map();
function trailing(data, years) {
  const latest = data[0];
  if (!latest) return null;
  const [d, m, y] = latest.date.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  target.setMonth(target.getMonth() - Math.round(years * 12));
  const past = data.find((x) => {
    const [dd, mm, yy] = x.date.split('-').map(Number);
    return new Date(yy, mm - 1, dd) <= target;
  });
  if (!past) return null;
  const r = Number(latest.nav) / Number(past.nav);
  return years >= 1 ? (Math.pow(r, 1 / years) - 1) * 100 : (r - 1) * 100;
}

// name: finds candidates by scheme name; cat: must match the official SEBI category (null = skip check)
export const TOP_CATEGORIES = {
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

router.get('/top', async (req, res, next) => {
  try {
    const q = String(req.query.category || '');
    const def = TOP_CATEGORIES[q];
    if (!def) return res.status(400).json({ error: 'Choose a category' });
    const hit = topCache.get(q);
    if (hit && Date.now() - hit.at < TTL) return res.json(hit.data);
    const list = await allSchemes();
    const candidates = list
      .filter((f) => def.name.test(f.lc) && /regular|\breg\b/.test(f.lc) && /growth/.test(f.lc) && !/idcw|dividend|bonus|segregated|direct/.test(f.lc))
      .slice(0, 120);
    const rows = [];
    for (let i = 0; i < candidates.length; i += 8) {
      const batch = await Promise.all(
        candidates.slice(i, i + 8).map(async (f) => {
          try {
            const d = await cached(`${BASE}/${f.schemeCode}`);
            const data = d.data || [];
            const navDate = data[0]?.date;
            if (def.cat && !def.cat.test(d.meta?.scheme_category || '')) return null;
            // skip schemes that have stopped publishing NAVs (merged / wound up)
            if (!navDate || Date.now() - new Date(navDate.split('-').reverse().join('-')).getTime() > 15 * 86400000) return null;
            return {
              schemeCode: f.schemeCode, schemeName: f.schemeName, fundHouse: d.meta?.fund_house, category: d.meta?.scheme_category,
              nav: Number(data[0].nav), navDate, r1: trailing(data, 1), r3: trailing(data, 3), r5: trailing(data, 5),
            };
          } catch {
            return null;
          }
        })
      );
      rows.push(...batch.filter(Boolean));
    }
    rows.sort((a, b) => (b.r3 ?? -999) - (a.r3 ?? -999) || (b.r1 ?? -999) - (a.r1 ?? -999));
    topCache.set(q, { at: Date.now(), data: rows });
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

router.get('/categories', (_req, res) => res.json(Object.keys(TOP_CATEGORIES)));

router.get('/:code', async (req, res, next) => {
  try {
    if (!/^\d{3,7}$/.test(req.params.code)) return res.status(400).json({ error: 'Invalid scheme code' });
    const d = await cached(`${BASE}/${req.params.code}`);
    if (!d?.meta?.scheme_name) return res.status(404).json({ error: 'Scheme not found' });
    // Keep payload small: ~5 years of daily NAVs is plenty for charts and returns.
    res.json({ meta: d.meta, data: (d.data || []).slice(0, 1300) });
  } catch (e) {
    next(e);
  }
});

export default router;
