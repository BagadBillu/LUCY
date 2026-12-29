export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const round3 = (n) => Math.round((n + Number.EPSILON) * 1000) / 1000;
export const floor3 = (n) => Math.floor(n * 1000 + 1e-6) / 1000;

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ok = (n) => typeof n === 'number' && Number.isFinite(n);

// Always "−₹500", never "₹-500" and never "−₹0".
const signed = (n, text) => (n < 0 && /[1-9]/.test(text) ? `−₹${text}` : `₹${text}`);
export const rupees = (n) => (ok(n) ? signed(n, inr.format(Math.abs(n))) : '—');
export const rupees2 = (n) => (ok(n) ? signed(n, inr2.format(Math.abs(n))) : '—');
export const number = (n, d = 0) => (ok(n) ? new Intl.NumberFormat('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n) : '—');

export function pct(n, d = 2) {
  if (!ok(n)) return '—';
  const text = Math.abs(n).toFixed(d);
  return `${n < 0 && /[1-9]/.test(text) ? '−' : ''}${text}%`;
}

// Indian short form: ₹85,000 · ₹12.50 L · ₹1.20 Cr (99.996 L reads as 1.00 Cr, not "100.00 L")
export function compact(n) {
  if (!ok(n)) return '—';
  const a = Math.abs(n);
  if (round2(a / 1e5) >= 100) return signed(n, `${(a / 1e7).toFixed(2)} Cr`);
  if (Math.round(a) >= 1e5) return signed(n, `${(a / 1e5).toFixed(2)} L`);
  return rupees(n);
}

// Stamp duty is taken out of the purchase amount before units are allotted:
// net = amount ÷ (1 + 0.005%). Units are issued on the net amount.
export const STAMP_DUTY_RATE = 0.00005;
export function splitPurchase(amount) {
  const net = round2(amount / (1 + STAMP_DUTY_RATE));
  return { gross: amount, stampDuty: round2(amount - net), net };
}
// For the scale of a chart: ₹15 L instead of ₹15.00 L.
export const axisMoney = (n) => compact(n).replace(/\.?0+(?= (L|Cr)$)/, '');
