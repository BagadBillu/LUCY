// Small pieces every part of the engine uses.
import { istToday } from '../dates.js';

export class HttpError extends Error {
  constructor(status, message, extra) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}
export const fail = (status, message, extra) => { throw new HttpError(status, message, extra); };
export const need = (ok, message, extra) => { if (!ok) fail(400, message, extra); };

export const ROLES = ['client', 'employee', 'admin', 'broker', 'branch', 'rm'];
export const ROLE_LABEL = { client: 'Client', employee: 'Employee', admin: 'Admin', broker: 'Broker', branch: 'Branch', rm: 'RM' };

// Runs tasks for the same key one after another, so a double click or two open tabs
// can never spend the same units or money twice.
export function createLocks() {
  const tail = new Map();
  return async function withLock(key, task) {
    const before = tail.get(key) || Promise.resolve();
    const run = before.then(task, task);
    const settled = run.catch(() => {});
    tail.set(key, settled);
    try { return await run; } finally { if (tail.get(key) === settled) tail.delete(key); }
  };
}

export function createContext(deps) {
  const now = deps.now || Date.now;
  const ctx = {
    ...deps,
    now,
    today: () => istToday(now()),
    stamp: () => new Date(now()).toISOString(),
    withLock: createLocks(),
  };
  // Keeps a record of important actions (who did what and when).
  ctx.audit = (userId, action, detail = '') => {
    ctx.db.insert('events', { userId: userId || null, action, detail: String(detail).slice(0, 300) });
    const extra = ctx.db.all('events').length - 5000;
    if (extra > 0) ctx.db.removeOldest('events', extra);
  };
  return ctx;
}

// '/orders/:id/pay' -> matcher
export function compile(pattern) {
  const names = [];
  const re = new RegExp(`^${pattern.replace(/:([a-z]+)/gi, (_, n) => { names.push(n); return '([A-Za-z0-9_-]{1,80})'; })}$`);
  return (path) => {
    const m = re.exec(path);
    return m && Object.fromEntries(names.map((n, i) => [n, m[i + 1]]));
  };
}
