// The website's whole API as one function: handle({method, path, query, body, token}).
// The real server and the phone demo both call this, so they always follow the same rules.
import { createContext, compile, HttpError } from './core.js';
import { accountRoutes } from './accounts.js';
import { investingRoutes } from './investing.js';
import { marketRoutes } from './market.js';
import { officeRoutes } from './office.js';
import { performanceRoutes } from './performance.js';
import { createCaptcha } from '../captcha.js';

export { HttpError };

export function createEngine(deps) {
  const ctx = createContext(deps);
  ctx.captcha = createCaptcha({ digest: ctx.digest, secret: ctx.config.secret, random: ctx.random, now: ctx.now });
  const routes = [];
  const on = (method, pattern, run, opts = {}) => routes.push({ method, match: compile(pattern), run, ...opts });
  officeRoutes(ctx, on);
  accountRoutes(ctx, on);
  investingRoutes(ctx, on);
  marketRoutes(ctx, on);
  performanceRoutes(ctx, on);
  on('GET', '/meta', () => ({ mode: ctx.config.exchangeMode, exchanges: ctx.exchanges, defaultExchange: ctx.config.defaultExchange, setupNeeded: !ctx.db.find('users', (u) => u.role === 'admin'), today: ctx.today(), navDate: ctx.funds.asOf() }));

  function whoIs(token) {
    const t = token && ctx.readToken(token);
    const user = t && ctx.db.find('users', (u) => u.id === t.sub);
    return user && !user.disabled && (user.tokenVersion || 0) === t.v ? user : null;
  }

  async function handle({ method, path, query = {}, body, token }) {
    try {
      // Exact addresses win over ones with a changing part (/funds/top before /funds/:code).
      let found = null;
      let pathExists = false;
      for (const r of routes) {
        const params = r.match(path);
        if (!params) continue;
        pathExists = true;
        if (r.method === method && (!found || Object.keys(params).length < Object.keys(found.params).length)) found = { r, params };
      }
      if (!found) return pathExists ? { status: 405, body: { error: 'Not allowed.' } } : { status: 404, body: { error: 'Not found.' } };
      const { r, params } = found;
      const user = r.auth || r.optionalAuth ? whoIs(token) : null;
      if (r.auth && !user) return { status: 401, body: { error: 'Please sign in.' } };
      if (r.roles && !r.roles.includes(user.role)) return { status: 403, body: { error: 'Your account does not have access to this.' } };
      const safeBody = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
      const out = await r.run({ user, params, query, body: safeBody });
      return out && typeof out.status === 'number' && 'body' in out ? out : { status: 200, body: out };
    } catch (e) {
      if (e instanceof HttpError || (Number.isInteger(e.status) && e.status >= 400 && e.status < 600)) return { status: e.status, body: { error: e.message, ...(e.extra || {}) } };
      ctx.log?.(e);
      return { status: 500, body: { error: 'Something went wrong. Please try again.' } };
    }
  }

  // Books SIP instalments that have fallen due, one client at a time.
  async function runDueSips() {
    const users = new Set(ctx.db.all('sips', (s) => s.status === 'ACTIVE').map((s) => s.userId));
    for (const id of users) await ctx.withLock(id, () => ctx.runDueSips(id));
  }
  return { handle, runDueSips, ctx };
}
