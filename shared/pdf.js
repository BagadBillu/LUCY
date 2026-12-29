// Writes the "Download Report" PDF. It works without any library and without a server.
// makePdf() takes plain texts, numbers and chart rows and returns the bytes of the file.
import { axisMoney } from './money.js';
import { ticks, ticksBetween } from './scale.js';

const [W, H, M] = [595.28, 841.89, 42]; // A4 page and its margin, in points
const INK = '#191a18';
const GREY = '#5b6157';
const RULE = '#d9ddd3';
export const PDF_COLORS = { green: '#5f8631', white: '#b7d58f' }; // the page's green and white, on paper

// Widths of the built-in Helvetica letters (space to ~), in thousandths of the font size.
const REGULAR = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
const MORE = { '’': [0x92, 222], '‘': [0x91, 222], '“': [0x93, 333], '”': [0x94, 333], '–': [0x96, 556], '—': [0x97, 1000], '•': [0x95, 350], '…': [0x85, 1000], '·': [0xb7, 278], '©': [0xa9, 737], ' ': [0x20, 278] };

// The built-in font has no rupee sign, so amounts are written with "Rs.".
export const plain = (text) => [...String(text ?? '').replace(/₹\s?(?=\d)/g, 'Rs. ').replace(/₹/g, 'Rs.').replace(/−/g, '-')].map((c) => (/[ -~]/.test(c) || MORE[c] ? c : c.normalize('NFD').replace(/[^ -~]/g, '') || '?')).join('');
const widthOf = (text, size, bold) => [...text].reduce((s, c) => s + (MORE[c] ? MORE[c][1] : (bold ? BOLD : REGULAR)[c.charCodeAt(0) - 32]), 0) * size / 1000;
const encode = (text) => [...text].map((c) => (MORE[c] ? String.fromCharCode(MORE[c][0]) : c)).join('').replace(/[\\()]/g, '\\$&');
const rgb = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
const n2 = (v) => String(Math.round(v * 100) / 100);

function wrapText(text, size, bold, width) {
  const lines = [];
  let line = '';
  for (const word of plain(text).split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && widthOf(next, size, bold) > width) { lines.push(line); line = word; } else line = next;
  }
  return line ? [...lines, line] : lines;
}

class Paper {
  constructor(foot, head) { this.pages = []; this.foot = foot; this.head = head; this.add(); }
  add() { this.ops = []; this.pages.push(this.ops); this.y = H - M; this.head?.(this, this.pages.length); }
  room(height) { if (this.y - height < 64) this.add(); }
  put(op) { this.ops.push(op); }
  text(x, y, text, { size = 10, bold = false, color = INK, align = 'left', width } = {}) {
    let t = plain(text);
    if (width) while (t.length > 1 && widthOf(t, size, bold) > width) t = `${t.slice(0, -2)}…`;
    const w = widthOf(t, size, bold);
    this.put(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${n2(align === 'right' ? x - w : align === 'center' ? x - w / 2 : x)} ${n2(y)} Td (${encode(t)}) Tj ET`);
  }
  rect(x, y, w, h, color) { if (w > 0 && h > 0) this.put(`${rgb(color)} rg ${n2(x)} ${n2(y)} ${n2(w)} ${n2(h)} re f`); }
  line(x1, y1, x2, y2, color = RULE, w = 0.6) { this.put(`${rgb(color)} RG ${w} w ${n2(x1)} ${n2(y1)} m ${n2(x2)} ${n2(y2)} l S`); }
  path(points, color, w = 1.4) { if (points.length > 1) this.put(`${rgb(color)} RG ${w} w 1 j ${points.map(([x, y], i) => `${n2(x)} ${n2(y)} ${i ? 'l' : 'm'}`).join(' ')} S`); }
  title(text) { this.room(60); this.y -= 26; this.text(M, this.y, text, { size: 12.5, bold: true }); this.y -= 12; }
}

// Two lists side by side, for example "Your inputs" and "Results".
function pairs(p, { columns }) {
  const gap = 28;
  const w = (W - 2 * M - gap * (columns.length - 1)) / columns.length;
  p.room(30 + 20 * Math.max(...columns.map((c) => c.rows.length)));
  const top = p.y;
  let low = top;
  columns.forEach((c, i) => {
    const x = M + i * (w + gap);
    let y = top - 24;
    p.text(x, y, c.title, { size: 12.5, bold: true });
    y -= 8;
    for (const [label, value] of c.rows) {
      const size = 9.5;
      const room = w - widthOf(plain(value), size, true) - 10;
      const lines = wrapText(label, size, false, room);
      p.line(x, y, x + w, y);
      lines.forEach((l, k) => p.text(x, y - 13 - k * 11, l, { size, color: GREY }));
      p.text(x + w, y - 13, value, { size, bold: true, align: 'right' });
      y -= 9 + lines.length * 11;
    }
    p.line(x, y, x + w, y);
    low = Math.min(low, y);
  });
  p.y = low;
}

function frame(p, title, lines, height, scale, words, xName) {
  p.title(title);
  p.room(height + 50);
  const box = { l: M + 56, r: W - M, t: p.y - 8, b: p.y - 8 - height };
  const Y = (v) => box.b + ((v - scale[0]) / (scale[scale.length - 1] - scale[0] || 1)) * height;
  for (const t of scale) { p.line(box.l, Y(t), box.r, Y(t)); p.text(box.l - 6, Y(t) - 3, words(t), { size: 8, color: GREY, align: 'right' }); }
  let x = box.l;
  const ly = box.b - 30;
  for (const l of lines) { p.rect(x, ly, 8, 8, PDF_COLORS[l.color] || l.color); p.text(x + 12, ly + 1, l.label, { size: 9, color: GREY }); x += 26 + widthOf(plain(l.label), 9, false); }
  if (xName) p.text(box.r, ly + 1, xName, { size: 9, color: GREY, align: 'right' });
  p.y = ly - 4;
  return { box, Y };
}

function bars(p, { title, rows, lines, kind, xName }) {
  const shown = lines.filter((l) => !(kind === 'used' && l.key === 'balance'));
  const curve = kind === 'used' ? lines.find((l) => l.key === 'balance') : null;
  const stacked = kind === 'stack';
  const top = Math.max(...rows.map((r) => (stacked ? lines.reduce((s, l) => s + r[l.key], 0) : Math.max(...lines.map((l) => r[l.key])))));
  const { box, Y } = frame(p, title, lines, 150, ticks(top), axisMoney, xName);
  const slot = (box.r - box.l) / rows.length;
  const each = stacked ? 1 : shown.length;
  const w = Math.min((slot * 0.72) / each, 30);
  const every = Math.ceil(rows.length / 20);
  const middles = [];
  rows.forEach((r, i) => {
    const mid = box.l + slot * (i + 0.5);
    let base = 0;
    shown.forEach((l, k) => {
      const from = stacked ? base : 0;
      const x = mid - (w * each) / 2 + (stacked ? 0 : k * w);
      p.rect(x + (stacked ? 0 : 0.5), Y(from) + (stacked && k ? 0.8 : 0), w - (stacked ? 0 : 1), Y(from + r[l.key]) - Y(from) - (stacked && k ? 0.8 : 0), PDF_COLORS[l.color]);
      base += r[l.key];
    });
    if (curve) middles.push([mid, Y(r[curve.key])]);
    if (i % every === 0) p.text(mid, box.b - 12, r.x, { size: 8, color: GREY, align: 'center' });
  });
  if (curve) p.path(middles, PDF_COLORS[curve.color], 2);
}

function curves(p, { title, rows, lines, from0 = true }) {
  const all = rows.flatMap((r) => lines.map((l) => r[l.key])).filter(Number.isFinite);
  const { box, Y } = frame(p, title, lines, 150, from0 ? ticks(Math.max(...all)) : ticksBetween(Math.min(...all), Math.max(...all)), axisMoney);
  const end = rows.length - 1;
  const place = (i) => (Number.isFinite(rows[0].t) ? (rows[i].t - rows[0].t) / (rows[end].t - rows[0].t || 1) : i / (end || 1)); // by date when `t` is given
  const X = (i) => box.l + place(i) * (box.r - box.l);
  [...lines].reverse().forEach((l) => p.path(rows.map((r, i) => [X(i), Y(r[l.key])]), PDF_COLORS[l.color] || l.color, 1.5));
  const marks = [0, 1 / 3, 2 / 3, 1].map((part) => rows.findIndex((_, i) => place(i) >= part - 1e-9));
  [...new Set(marks)].forEach((i, k, a) => p.text(X(i), box.b - 12, rows[i].xLabel ?? rows[i].x, { size: 8, color: GREY, align: k === 0 ? 'left' : k === a.length - 1 ? 'right' : 'center' }));
}

function table(p, { title, head, rows }) {
  p.title(title);
  const size = head.length > 6 ? 7.6 : 8.6;
  const w = (W - 2 * M) / head.length;
  const top = () => {
    p.rect(M, p.y - 18, W - 2 * M, 18, PDF_COLORS.green);
    head.forEach((h, i) => p.text(i ? M + w * (i + 1) - 6 : M + 6, p.y - 12.5, h, { size, bold: true, color: '#ffffff', align: i ? 'right' : 'left', width: w - 8 }));
    p.y -= 18;
  };
  p.room(60);
  top();
  rows.forEach((r, k) => {
    if (p.y - 15 < 64) { p.add(); p.y -= 6; top(); }
    if (k % 2) p.rect(M, p.y - 15, W - 2 * M, 15, '#f3f6ee');
    r.forEach((c, i) => p.text(i ? M + w * (i + 1) - 6 : M + 6, p.y - 10.7, c, { size, align: i ? 'right' : 'left', width: w - 8 }));
    p.y -= 15;
  });
}

function notes(p, { title, items }) {
  if (title) p.title(title);
  else p.y -= 14;
  for (const t of items) {
    const lines = wrapText(t, 8.6, false, W - 2 * M);
    p.room(lines.length * 11.5 + 6);
    for (const l of lines) { p.y -= 11.5; p.text(M, p.y, l, { size: 8.6, color: GREY }); }
    p.y -= 5;
  }
}

const PARTS = { pairs, bars, curves, table, notes };

// brand: { name, lines: [text…], foot: text } · logo: { bytes, width, height } of a JPEG, or nothing
export function makePdf({ title, subtitle, date, brand, logo, parts, made = new Date() }) {
  const head = (p, no) => {
    p.rect(0, H - 78, W, 78, INK);
    if (logo) { const h = 50; const w = (logo.width / logo.height) * h; p.put(`q ${n2(w)} 0 0 ${h} ${M} ${n2(H - 64)} cm /Logo Do Q`); } else p.text(M, H - 46, brand.name, { size: 18, bold: true, color: '#ffffff' });
    brand.lines.forEach((l, i) => p.text(W - M, H - 34 - i * 13, l, { size: 9, color: '#e8ebe2', align: 'right' }));
    p.y = H - 78;
    if (no > 1) return;
    p.text(M, H - 112, title, { size: 19, bold: true, width: 390 });
    p.text(W - M, H - 112, date, { size: 9.5, color: GREY, align: 'right' });
    if (subtitle) p.text(M, H - 128, subtitle, { size: 10.5, color: GREY, width: W - 2 * M });
    p.y = H - (subtitle ? 132 : 118);
  };
  const paper = new Paper(brand.foot, head);
  for (const part of parts) if (part) PARTS[part.type](paper, part);

  paper.pages.forEach((ops, i) => {
    paper.ops = ops;
    paper.line(M, 46, W - M, 46);
    wrapText(brand.foot, 7.6, false, W - 2 * M - 60).slice(0, 2).forEach((l, k) => paper.text(M, 35 - k * 9.5, l, { size: 7.6, color: GREY }));
    paper.text(W - M, 35, `Page ${i + 1} of ${paper.pages.length}`, { size: 7.6, color: GREY, align: 'right' });
  });

  // The file itself: numbered objects, then a table with the place of each one.
  const chunks = [];
  const places = [];
  let size = 0;
  const put = (part) => { const b = typeof part === 'string' ? Uint8Array.from(part, (c) => c.charCodeAt(0) & 255) : part; chunks.push(b); size += b.length; };
  const object = (...body) => { places.push(size); put(`${places.length} 0 obj\n`); body.forEach(put); put('\nendobj\n'); };
  const first = logo ? 7 : 6;
  const stamp = made.toISOString().replace(/[-:T]/g, '').slice(0, 14);
  put('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  object('<< /Type /Catalog /Pages 2 0 R /Lang (en-IN) /ViewerPreferences << /DisplayDocTitle true >> >>');
  object(`<< /Type /Pages /Count ${paper.pages.length} /Kids [${paper.pages.map((_, i) => `${first + i * 2} 0 R`).join(' ')}] >>`);
  object('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  object('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  object(`<< /Title (${encode(plain(title))}) /Author (${encode(plain(brand.name))}) /CreationDate (D:${stamp}Z) >>`);
  if (logo) object(`<< /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.bytes.length} >>\nstream\n`, logo.bytes, '\nendstream');
  paper.pages.forEach((ops, i) => {
    const body = ops.join('\n');
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${logo ? ' /XObject << /Logo 6 0 R >>' : ''} >> /Contents ${first + i * 2 + 1} 0 R >>`);
    object(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
  });
  const start = size;
  put(`xref\n0 ${places.length + 1}\n0000000000 65535 f \n${places.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${places.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}
