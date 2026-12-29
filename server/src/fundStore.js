// Official fund data from AMFI, refreshed in the background and kept on disk, so pages
// never wait for a download and the site still works when AMFI is down.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseNavAll, parseSchemeMaster, parseNavHistory, buildFundList, trailingReturn } from '../../shared/amfi.js';
import { fromMfapi, trimAtBreak, withLatest, navOnOrAfter } from '../../shared/nav.js';
import { addDays, addYears, daysBetween, toAmfiDate } from '../../shared/dates.js';

const AMFI = 'https://portal.amfiindia.com';
const YEARS = [1, 3, 5];
const HOUR = 3600000;
const SNAPSHOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data/funds-snapshot.json');

export async function getText(url, ms) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; fund-website)' } });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return res.text();
}

export function createFundStore({ dataDir, log = console.log, offline = false, fetchText = getText, now = Date.now }) {
  const dir = path.join(dataDir, 'cache');
  fs.mkdirSync(dir, { recursive: true });
  const read = (name) => { try { return JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')); } catch { return null; } };
  const write = (name, data) => { const f = path.join(dir, name); fs.writeFileSync(`${f}.tmp`, JSON.stringify(data)); fs.renameSync(`${f}.tmp`, f); };

  // funds: what can be bought · navs: latest NAV of every live scheme (for old holdings)
  let state = { asOf: null, returnsAsOf: null, source: 'none', funds: [], navs: {} };
  let byCode = new Map();
  function use(next) { state = { navs: {}, ...next }; byCode = new Map(state.funds.map((f) => [f.code, f])); }
  const saved = read('funds.json');
  if (saved?.funds?.length > 500) use(saved);
  else if (fs.existsSync(SNAPSHOT)) use({ ...JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8')), source: 'snapshot' });

  // ── NAVs from 1, 3 and 5 years ago ── only the days not already on disk are downloaded.
  // When fund houses merge, AMFI gives a scheme a new code, but its ISIN stays the same.
  // Older prices are then found by ISIN, and `was` remembers the earlier code.
  async function anchors(asOf, funds) {
    const store = read('old-navs.json') || {};
    store.was ||= {};
    await Promise.all(YEARS.map(async (y) => {
      const to = addYears(asOf, -y);
      const from = addDays(to, -9);
      const have = store[y];
      const covered = have && have.from <= from && have.to >= from;
      const start = covered ? addDays(have.to, 1) : from;
      const navs = covered ? have.navs : {};
      if (start <= to) {
        const text = await fetchText(`${AMFI}/DownloadNAVHistoryReport_Po.aspx?frmdt=${toAmfiDate(start)}&todt=${toAmfiDate(to)}`, 90000);
        const { prices, codeOf } = parseNavHistory(text);
        if (!covered && prices.size < 1000) throw new Error('AMFI history file looks incomplete');
        for (const { code, isin } of funds) {
          const before = prices.has(code) ? null : codeOf.get(isin);
          const list = prices.get(before || code);
          if (list) navs[code] = [...(navs[code] || []), ...list.map((p) => [p.date, p.nav])];
          if (before) store.was[code] = before;
        }
      }
      for (const code of Object.keys(navs)) navs[code] = navs[code].filter(([d]) => d >= addDays(from, -3));
      store[y] = { from: covered ? (have.from > addDays(from, -3) ? have.from : addDays(from, -3)) : from, to: covered && have.to > to ? have.to : to, navs };
    }));
    write('old-navs.json', store);
    return store;
  }

  async function schemeMaster() {
    const kept = read('master.json');
    if (kept && now() - kept.at < 7 * 24 * HOUR) return new Map(kept.rows);
    try {
      const map = parseSchemeMaster(await fetchText(`${AMFI}/DownloadSchemeData_Po.aspx?mf=0`, 90000));
      if (map.size < 5000) throw new Error('AMFI scheme file looks incomplete');
      write('master.json', { at: now(), rows: [...map] });
      return map;
    } catch (e) {
      if (kept) { log(`Fund list: using last week's scheme file (${e.message})`); return new Map(kept.rows); }
      throw e;
    }
  }

  let busy = null;
  async function load() {
    const [navText, master] = await Promise.all([fetchText(`${AMFI}/spages/NAVAll.txt`, 60000), schemeMaster()]);
    const rows = parseNavAll(navText);
    if (rows.length < 5000) throw new Error('AMFI NAV file looks incomplete');
    const { asOf, funds } = buildFundList(rows, master);
    if (funds.length < 500) throw new Error('too few funds recognised – AMFI may have changed its file');
    if (state.asOf && asOf < state.asOf) return;

    // Yesterday's NAV gives the one-day change in the portfolio.
    const navs = {};
    for (const r of rows) {
      if (!(r.nav > 0) || !r.date || r.date < addDays(asOf, -30)) continue;
      const old = state.navs[r.code];
      const prev = old && old[1] < r.date && daysBetween(old[1], r.date) <= 7 ? old[0] : old?.[1] === r.date ? old[2] ?? null : null;
      navs[r.code] = [r.nav, r.date, prev];
    }
    let returnsAsOf = state.returnsAsOf;
    let withReturns;
    try {
      const store = await anchors(asOf, funds);
      withReturns = funds.map((f) => ({ ...f, ...(store.was[f.code] ? { was: store.was[f.code] } : {}), ...Object.fromEntries(YEARS.map((y) => [`r${y}`, trailingReturn(f, (store[y].navs[f.code] || []).map(([date, nav]) => ({ date, nav })), y)])) }));
      returnsAsOf = asOf;
    } catch (e) {
      // Keep the last correct returns (with their own date) and try again later.
      log(`Fund returns not refreshed: ${e.message}`);
      withReturns = funds.map((f) => ({ ...f, ...(byCode.get(f.code)?.was ? { was: byCode.get(f.code).was } : {}), r1: byCode.get(f.code)?.r1 ?? null, r3: byCode.get(f.code)?.r3 ?? null, r5: byCode.get(f.code)?.r5 ?? null }));
    }
    use({ asOf, returnsAsOf, source: 'amfi', at: now(), funds: withReturns, navs });
    write('funds.json', state);
    log(`Fund list ready: ${funds.length} funds, NAV of ${asOf}`);
  }
  const refresh = () => (busy ||= load().finally(() => { busy = null; }));

  let timer = null;
  function start() {
    if (offline) return;
    const tick = async () => {
      let wait = 2 * HOUR;
      try { await refresh(); if (state.returnsAsOf !== state.asOf) wait = HOUR / 6; } catch (e) { log(`Fund list not refreshed (will retry): ${e.message}`); wait = HOUR / 6; }
      timer = setTimeout(tick, wait);
      timer.unref();
    };
    const fresh = state.source === 'amfi' && now() - (state.at || 0) < HOUR;
    timer = setTimeout(tick, fresh ? HOUR : 500);
    timer.unref();
  }

  // ── Full price history of one fund (for charts) ──
  const cache = new Map();
  const waiting = new Map();
  async function fetchOne(code) {
    for (let attempt = 0; ; attempt++) {
      try { return fromMfapi(JSON.parse(await fetchText(`https://api.mfapi.in/mf/${code}`, 9000))); } catch (e) { if (attempt >= 1) throw e; }
    }
  }
  async function fetchHistory(code) {
    const before = byCode.get(code)?.was;
    const [own, older] = await Promise.all([fetchOne(code), before ? fetchOne(before).catch(() => []) : []]);
    return own.length ? trimAtBreak([...older.filter((p) => p.date < own[0].date), ...own]) : own;
  }
  async function rawHistory(code) {
    const hit = cache.get(code);
    if (hit && now() - hit.at < 6 * HOUR) return hit.list;
    if (offline) return hit?.list || [];
    if (!waiting.has(code)) {
      waiting.set(code, fetchHistory(code).then((list) => {
        if (!list.length) throw new Error('no price history');
        cache.delete(code);
        cache.set(code, { at: now(), list });
        if (cache.size > 300) cache.delete(cache.keys().next().value);
        return list;
      }).finally(() => waiting.delete(code)));
    }
    try { return await waiting.get(code); } catch (e) { if (hit) return hit.list; throw e; }
  }

  const latest = (code) => {
    const n = state.navs[code];
    if (n) return { nav: n[0], date: n[1], prev: n[2] ?? null };
    const f = byCode.get(code);
    return f ? { nav: f.nav, date: f.date, prev: null } : null;
  };
  const history = async (code) => withLatest(await rawHistory(code), latest(code));
  return {
    start, refresh, latest, history,
    stop: () => clearTimeout(timer),
    list: () => state.funds,
    get: (code) => byCode.get(code) || null,
    asOf: () => state.asOf,
    returnsAsOf: () => state.returnsAsOf,
    source: () => state.source,
    // NAV of the first working day on or after a date; null while it is not published.
    async navFor(code, date) {
      const l = latest(code);
      if (!l || l.date < date) return null;
      if (l.date === date) return l;
      const list = await history(code).catch(() => []);
      const p = navOnOrAfter(list, date);
      if (p && daysBetween(date, p.date) <= 10) return p;
      return daysBetween(date, l.date) <= 4 ? l : null;
    },
  };
}
