import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createFundStore } from '../src/fundStore.js';
import { parseRss, readQuote } from '../src/feeds.js';

const HEAD = 'Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;Scheme Name;Plan;Option;Net Asset Value;Date';
const navFile = (date, bump = 0, n = 6000) => `${HEAD}\n\nOpen Ended Schemes(Equity Scheme - Flexi Cap Fund)\n\nTest Mutual Fund\n\n${Array.from({ length: n }, (_, i) => `${100000 + i};INF${i};-;Test Fund ${i};Regular;Growth;${100 + (i % 50) + bump};${date}`).join('\n')}\n`;
const master = `AMC,Code,Scheme Name,Scheme Type,Scheme Category,Scheme NAV Name,Scheme Minimum Amount,Launch Date,Closure Date,ISIN\n${Array.from({ length: 6000 }, (_, i) => `Test,${100000 + i},Test Fund ${i},Open Ended,Equity Scheme - Flexi Cap Fund,Test Fund ${i} - Regular - Growth,500,01-Jan-2010,,INF${i}`).join('\n')}`;
const quiet = () => {};

test('fund store: an incomplete download never replaces good data', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'funds-test-'));
  let nav = navFile('28-Dec-2026'); let history = 'fail'; let clock = Date.parse('2026-12-28T18:00:00Z');
  const fetchText = async (url) => { if (/NAVAll/.test(url)) return nav; if (/SchemeData/.test(url)) return master; if (/History/.test(url)) { if (history === 'fail') throw new Error('timeout'); return history; } throw new Error(url); };
  const store = createFundStore({ dataDir: dir, fetchText, log: quiet, now: () => clock });
  assert.equal(store.source(), 'snapshot');
  await store.refresh();
  assert.equal(store.source(), 'amfi'); assert.equal(store.list().length, 6000); assert.equal(store.get('100000').r1, null); // history failed: no return is shown, nothing invented
  nav = navFile('29-Dec-2026', 1); await store.refresh();
  assert.deepEqual(store.latest('100000'), { nav: 101, date: '2026-12-29', prev: 100 });
  await store.refresh(); assert.equal(store.latest('100000').prev, 100); // the same file again keeps yesterday's NAV
  for (const bad of ['<html>Object moved</html>', navFile('30-Dec-2026', 5, 20), navFile('20-Dec-2026')]) { nav = bad; await store.refresh().catch(quiet); assert.equal(store.latest('100000').nav, 101); assert.equal(store.asOf(), '2026-12-29'); }
  const again = createFundStore({ dataDir: dir, fetchText, log: quiet, now: () => clock }); assert.equal(again.latest('100000').nav, 101); // survives a restart
  fs.rmSync(dir, { recursive: true });
});
test('fund store: a fund that got a new code in a merger keeps its older prices', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'funds-test-'));
  const isin = (i) => `INF${String(i).padStart(9, '0')}`;
  const nav = navFile('28-Dec-2026').replace(/;INF(\d+);/g, (_, i) => `;${isin(i)};`);
  // Two and more years ago fund 100000 was listed as 55; fund 100001 has kept its code.
  const old = (day, rows) => `Scheme Code;Scheme Name;Plan;Option;ISIN Div Payout/ISIN Growth;ISIN Div Reinvestment;Net Asset Value;Date\n${rows.map(([code, i, v]) => `${code};Old name;;;${isin(i)};;${v};${day}`).join('\n')}\n${Array.from({ length: 1200 }, (_, i) => `${200000 + i};Other;;;${isin(900000 + i)};;10;${day}`).join('\n')}`;
  const day = (url) => /todt=([\w-]+)/.exec(url)[1];
  const fetchText = async (url) => {
    if (/NAVAll/.test(url)) return nav; if (/SchemeData/.test(url)) return master;
    if (/History/.test(url)) return old(day(url), day(url).endsWith('2025') ? [[100000, 0, 80], [100001, 1, 101]] : [[55, 0, 50], [100001, 1, 101]]);
    if (url.endsWith('/mf/100000')) return JSON.stringify({ data: [{ date: '24-12-2026', nav: '99' }, { date: '23-12-2026', nav: '98' }] });
    if (url.endsWith('/mf/55')) return JSON.stringify({ data: [{ date: '23-12-2026', nav: '97.5' }, { date: '22-12-2026', nav: '97' }, { date: '21-12-2026', nav: '96' }] });
    throw new Error(url);
  };
  const store = createFundStore({ dataDir: dir, fetchText, log: quiet, now: () => Date.parse('2026-12-28T18:00:00Z') });
  await store.refresh();
  const f = store.get('100000');
  assert.deepEqual([f.r1, f.r3, f.r5, f.was], [25, 25.99, 14.87, '55']);      // 80, 50 and 50 have become 100
  assert.deepEqual([store.get('100001').r5, store.get('100001').was], [0, undefined]);
  assert.deepEqual((await store.history('100000')).map((p) => p.nav), [96, 97, 98, 99, 100]); // older prices, then its own, then today's
  fs.rmSync(dir, { recursive: true });
});
test('news: each story keeps its own summary, codes are decoded, unsafe links dropped', () => {
  const rss = '<rss><item><title>M&amp;amp;A &#8211; news</title><link>https://a.test/1</link><description><![CDATA[<p>One &amp; two</p><img src="https://a.test/i.jpg">]]></description><pubDate>Mon, 28 Dec 2026 10:00:00 GMT</pubDate></item><item><title>Bad</title><link>javascript:alert(1)</link></item><item><title>Second</title><link>https://a.test/2</link><description>Other text</description><pubDate>nonsense</pubDate></item></rss>';
  const items = parseRss(rss, 'A');
  assert.deepEqual(items.map((x) => [x.title, x.summary, x.link]), [['M&A – news', 'One & two', 'https://a.test/1'], ['Second', 'Other text', 'https://a.test/2']]);
  assert.equal(items[1].date, null); assert.deepEqual(parseRss('not xml', 'A'), []);
});
test('ticker: a faulty quote is dropped instead of shown', () => {
  const q = (regularMarketPrice, chartPreviousClose) => readQuote({ chart: { result: [{ meta: { regularMarketPrice, chartPreviousClose, regularMarketTime: 1798527200 } }] } });
  assert.equal(q(101, 100).pct.toFixed(2), '1.00'); assert.equal(q(195.9, 100), null); assert.equal(q(0, 100), null); assert.equal(readQuote({}), null);
});
