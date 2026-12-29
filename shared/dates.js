// All business dates are Indian dates kept as plain 'YYYY-MM-DD' text.
// Keeping them as text (not Date objects) means no time-zone conversion can
// ever move a SIP or NAV date by a day.
const IST_OFFSET = 5.5 * 60 * 60 * 1000;
const DAY = 86400000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n) => String(n).padStart(2, '0');
const utc = (iso) => Date.parse(`${iso}T00:00:00Z`);

export const toIso = (ms) => new Date(ms).toISOString().slice(0, 10);
export const istToday = (now = Date.now()) => toIso(now + IST_OFFSET);

export function isIsoDate(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s)) && toIso(utc(s)) === s;
}

export const addDays = (iso, n) => toIso(utc(iso) + n * DAY);
export const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / DAY);
export const lastDayOfMonth = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();

// 31 Jan + 1 month = 28/29 Feb (never spills into March).
export function addMonths(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  return `${year}-${pad(month)}-${pad(Math.min(d, lastDayOfMonth(year, month)))}`;
}
export const addYears = (iso, n) => addMonths(iso, n * 12);

export function ageOn(dob, on) {
  const [y1, m1, d1] = dob.split('-').map(Number);
  const [y2, m2, d2] = on.split('-').map(Number);
  return y2 - y1 - (m2 < m1 || (m2 === m1 && d2 < d1) ? 1 : 0);
}

// '28-Dec-2026' (AMFI) -> '2026-12-28'
export function fromAmfiDate(s) {
  const m = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(String(s || '').trim());
  if (!m) return null;
  const month = MONTHS.findIndex((x) => x.toLowerCase() === m[2].toLowerCase()) + 1;
  const iso = `${m[3]}-${pad(month)}-${pad(m[1])}`;
  return month && isIsoDate(iso) ? iso : null;
}
// '2026-12-28' -> '28-Dec-2026'
export const toAmfiDate = (iso) => `${iso.slice(8, 10)}-${MONTHS[Number(iso.slice(5, 7)) - 1]}-${iso.slice(0, 4)}`;

// '24-12-2026' (mfapi.in) -> '2026-12-24'
export function fromDmy(s) {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(s || '').trim());
  const iso = m && `${m[3]}-${m[2]}-${m[1]}`;
  return iso && isIsoDate(iso) ? iso : null;
}

// '28 Dec 2026' for people
export const niceDate = (iso) =>
  isIsoDate(String(iso || '').slice(0, 10)) ? `${iso.slice(8, 10)} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}` : '—';

export const isWeekend = (iso) => [0, 6].includes(new Date(utc(iso)).getUTCDay());

// First SIP date on or after (from + minGapDays), on the chosen day of the month.
export function firstSipDate(sipDay, from, minGapDays = 0) {
  const earliest = addDays(from, minGapDays);
  const inThisMonth = `${earliest.slice(0, 8)}${pad(sipDay)}`;
  return inThisMonth >= earliest ? inThisMonth : addMonths(inThisMonth, 1);
}

// Every instalment date after `after` (exclusive) up to `until` (inclusive).
export function sipDatesDue(startDate, after, until) {
  const out = [];
  for (let i = 0; i < 1200; i++) {
    const d = addMonths(startDate, i);
    if (d > until) break;
    if (!after || d > after) out.push(d);
  }
  return out;
}

// Indian financial year: 'FY 2026-27' runs 1 Apr 2026 – 31 Mar 2027
export function financialYear(iso) {
  const y = Number(iso.slice(0, 4)) - (iso.slice(5, 7) < '04' ? 1 : 0);
  return { label: `FY ${y}-${pad((y + 1) % 100)}`, from: `${y}-04-01`, to: `${y + 1}-03-31` };
}
