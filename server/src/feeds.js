// News headlines (public RSS feeds) and the market ticker.
import { getText } from './fundStore.js';

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', '#39': "'" };
const decodeOnce = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+|#39);/gi, (all, e) => {
  if (/^#x/i.test(e)) return String.fromCodePoint(Math.min(parseInt(e.slice(2), 16) || 32, 0x10ffff));
  if (/^#\d/.test(e)) return String.fromCodePoint(Math.min(Number(e.slice(1)) || 32, 0x10ffff));
  return NAMED[e.toLowerCase()] ?? all;
});
// Some feeds escape twice ("M&amp;amp;A"), so decode until nothing changes.
function clean(raw) {
  let s = String(raw || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  for (let i = 0; i < 3; i++) { const t = decodeOnce(s); if (t === s) break; s = t; }
  return s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
const https = (u) => { const t = clean(u); return /^https:\/\/[^\s"'<>\\]+$/i.test(t) ? t : ''; };

export function parseRss(xml, source) {
  return [...String(xml).matchAll(/<item\b[\s\S]*?<\/item>/gi)].map(([item]) => {
    const tag = (name) => new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'i').exec(item)?.[1] || '';
    const image = /<(?:enclosure|media:content|media:thumbnail)\b[^>]*\burl="([^"]+)"/i.exec(item)?.[1] || /<image>\s*(?:<url>)?([^<\s]+)/i.exec(item)?.[1] || /<img\b[^>]*\bsrc=["']([^"']+)/i.exec(decodeOnce(tag('description')))?.[1] || '';
    const time = Date.parse(clean(tag('pubDate')));
    return { title: clean(tag('title')), link: https(tag('link')), summary: clean(tag('description')).slice(0, 280), image: https(image), date: Number.isFinite(time) ? new Date(time).toISOString() : null, source };
  }).filter((x) => x.title && x.link);
}

const ET = 'https://economictimes.indiatimes.com';
const FEEDS = [
  { key: 'ipo', label: 'IPO News', feeds: [['The Economic Times', `${ET}/markets/ipos/fpos/rssfeeds/14655708.cms`]] },
  { key: 'market', label: 'Market News', feeds: [['The Economic Times', `${ET}/markets/rssfeeds/1977021501.cms`], ['Mint', 'https://www.livemint.com/rss/markets']] },
  { key: 'popular', label: 'Popular News', feeds: [['Mint', 'https://www.livemint.com/rss/money'], ['The Economic Times', `${ET}/mf/rssfeeds/359241701.cms`]] },
];

// Serves the last good copy at once and refreshes behind the scenes.
function kept({ minutes, load, empty, log }) {
  let last = null;
  let busy = null;
  const refresh = () => (busy ||= load().then((v) => { last = { at: Date.now(), v }; return v; }).finally(() => { busy = null; }));
  return async () => {
    if (last && Date.now() - last.at < minutes * 60000) return last.v;
    const job = refresh().catch((e) => { log(e.message); if (last) last.at = Date.now() - (minutes - 1) * 60000; return last?.v || empty; });
    return last ? last.v : job;
  };
}

export function createNews({ offline, log = () => {}, fetchText = getText }) {
  const empty = { at: null, tabs: FEEDS.map(({ key, label }) => ({ key, label, items: [] })) };
  if (offline) return async () => empty;
  return kept({
    minutes: 15, empty, log: (m) => log(`News not refreshed: ${m}`),
    async load() {
      const tabs = await Promise.all(FEEDS.map(async ({ key, label, feeds }) => {
        const parts = await Promise.all(feeds.map(([name, url]) => fetchText(url, 12000).then((x) => parseRss(x, name)).catch(() => [])));
        const seen = new Set();
        const items = parts.flat().filter((x) => { const k = x.title.toLowerCase(); return !seen.has(k) && seen.add(k); });
        return { key, label, items: items.sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1)).slice(0, 24) };
      }));
      if (tabs.every((t) => !t.items.length)) throw new Error('no feed answered');
      return { at: new Date().toISOString(), tabs };
    },
  });
}

// Yahoo Finance's free feed, about 15 minutes late. Good for trying the site out. For a
// public business site use a licensed feed, or set TICKER=off in server/.env.
const SYMBOLS = [['SENSEX', '^BSESN', 2], ['NIFTY 50', '^NSEI', 2], ['BANK NIFTY', '^NSEBANK', 2], ['GOLD ($/oz)', 'GC=F', 2], ['SILVER ($/oz)', 'SI=F', 2], ['NASDAQ', '^IXIC', 2], ['FTSE', '^FTSE', 2], ['NIKKEI', '^N225', 2], ['CRUDE ($/bbl)', 'CL=F', 2], ['USD/INR', 'INR=X', 2], ['EURO/INR', 'EURINR=X', 2], ['POUND/INR', 'GBPINR=X', 2], ['YEN/INR', 'JPYINR=X', 4]];

export function readQuote(json) {
  const m = json?.chart?.result?.[0]?.meta;
  const [price, prev] = [m?.regularMarketPrice, m?.chartPreviousClose];
  if (!(price > 0) || !(prev > 0)) return null;
  const pct = (price / prev - 1) * 100;
  if (Math.abs(pct) > 25) return null; // a faulty quote, not a market move
  return { price, change: price - prev, pct, time: m.regularMarketTime ? new Date(m.regularMarketTime * 1000).toISOString() : null };
}
export function createTicker({ offline, enabled, log = () => {}, fetchText = getText }) {
  const empty = { items: [], at: null };
  if (offline || !enabled) return async () => empty;
  return kept({
    minutes: 5, empty, log: (m) => log(`Ticker not refreshed: ${m}`),
    async load() {
      const items = (await Promise.all(SYMBOLS.map(async ([name, symbol, digits]) => {
        try {
          const q = readQuote(JSON.parse(await fetchText(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`, 8000)));
          // Do not show a price older than a week as if it were current.
          return q && q.time && Date.now() - Date.parse(q.time) < 7 * 86400000 ? { name, digits, ...q } : null;
        } catch { return null; }
      }))).filter(Boolean);
      if (!items.length) throw new Error('no quotes');
      return { items, at: new Date().toISOString() };
    },
  });
}
