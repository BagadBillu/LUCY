export { rupees, rupees2, number, pct, compact, round2 } from '@shared/money.js';
export { niceDate } from '@shared/dates.js';
export { phoneText } from '@shared/site.js';

// "Tue Dec 01 2026", the way the news and blog cards show dates.
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function cardDate(value) {
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value || '');
  const d = new Date(iso ? `${value}T00:00:00Z` : Date.parse(value) + 330 * 60000); // Indian time
  if (Number.isNaN(d.getTime())) return '';
  return `${DAYS[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, '0')} ${d.getUTCFullYear()}`;
}
export const whatsappLink = (number, text) => `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
export const mapLink = (query) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
