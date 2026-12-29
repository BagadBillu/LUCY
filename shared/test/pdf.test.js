import test from 'node:test';
import assert from 'node:assert/strict';
import { makePdf, plain } from '../pdf.js';
import { rupees } from '../money.js';

const brand = { name: 'Alpha Moneyplant', lines: ['+91 81201 63163'], foot: 'Alpha Moneyplant – AMFI-registered Mutual Fund Distributor – ARN-361392' };
const text = (bytes) => Buffer.from(bytes).toString('latin1');

test('texts use only letters the PDF font has', () => {
  assert.equal(plain('Monthly investment (₹)'), 'Monthly investment (Rs.)');
  assert.equal(plain(rupees(-5000)), '-Rs. 5,000');
  assert.equal(plain('Café – “ok”'), 'Cafe – “ok”');
  assert.equal(plain('हिन्दी'), '??????');
  assert.equal(plain(null), '');
});
test('the file is a complete PDF: every object is where the table says it is', () => {
  const rows = Array.from({ length: 90 }, (_, i) => ({ x: i + 1, invested: (i + 1) * 1000, growth: i * 150 }));
  const pdf = text(makePdf({ title: 'Test (one)', subtitle: 'Sub \\ title', date: '29 Dec 2026', brand, parts: [
    { type: 'pairs', columns: [{ title: 'A', rows: [['One', '1']] }, { title: 'B', rows: [['A label that is much too long to fit on one single line of this narrow column', rupees(10)]] }] },
    { type: 'bars', title: 'Chart', kind: 'stack', xName: 'Year', rows, lines: [{ key: 'invested', label: 'Invested', color: 'green' }, { key: 'growth', label: 'Growth', color: 'white' }] },
    { type: 'curves', title: 'Lines', rows, lines: [{ key: 'invested', label: 'Invested', color: 'green' }] },
    { type: 'table', title: 'Table', head: ['Year', 'Invested'], rows: rows.map((r) => [r.x, rupees(r.invested)]) },
    { type: 'notes', title: 'Note', items: ['word '.repeat(400)] }] }));
  assert.ok(pdf.startsWith('%PDF-1.4') && pdf.endsWith('%%EOF\n'));
  const at = Number(/startxref\n(\d+)/.exec(pdf)[1]);
  assert.equal(pdf.slice(at, at + 4), 'xref');
  const places = [...pdf.slice(at).matchAll(/(\d{10}) 00000 n /g)].map((m) => Number(m[1]));
  assert.equal(places.length, Number(/\/Size (\d+)/.exec(pdf)[1]) - 1);
  places.forEach((p, i) => assert.ok(pdf.startsWith(`${i + 1} 0 obj`, p), `object ${i + 1}`));
  for (const m of pdf.matchAll(/<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/g)) assert.equal(m[2].length, Number(m[1]));
  const pages = Number(/\/Count (\d+)/.exec(pdf)[1]);
  assert.ok(pages >= 4, `${pages} pages`);
  assert.ok(pdf.includes('(Test \\(one\\)) Tj') && pdf.includes(`Page ${pages} of ${pages}`));
  assert.ok(!/NaN|undefined|Infinity/.test(pdf));
});
