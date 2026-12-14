// localStorage when available, in-memory fallback (e.g. sandboxed previews)
const mem = new Map();
let ok = false;
try {
  localStorage.setItem('__t', '1');
  localStorage.removeItem('__t');
  ok = true;
} catch { /* not available */ }

export const storage = {
  get: (k) => (ok ? localStorage.getItem(k) : mem.get(k) ?? null),
  set: (k, v) => (ok ? localStorage.setItem(k, v) : mem.set(k, v)),
  remove: (k) => (ok ? localStorage.removeItem(k) : mem.delete(k)),
};
