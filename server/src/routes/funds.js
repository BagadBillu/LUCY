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
  cache.set(url, { at: Date.now(), data });
  if (cache.size > 500) cache.delete(cache.keys().next().value);
  return data;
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
    const list = await cached(`${BASE}/search?q=${encodeURIComponent(q)}`);
    res.json(Array.isArray(list) ? list.slice(0, 60) : []);
  } catch (e) {
    next(e);
  }
});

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
