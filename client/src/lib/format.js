const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const rupees = (n) => (Number.isFinite(n) ? inr.format(n) : '—');
export const rupees2 = (n) => (Number.isFinite(n) ? inr2.format(n) : '—');
export const pct = (n, d = 2) => (Number.isFinite(n) ? `${n >= 0 ? '' : '−'}${Math.abs(n).toFixed(d)}%` : '—');

// Compact Indian notation: 12.5 L, 1.2 Cr
export function compact(n) {
  if (!Number.isFinite(n)) return '—';
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return rupees(n);
}

// mfapi dates are dd-mm-yyyy
export const parseNavDate = (s) => {
  const [d, m, y] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
