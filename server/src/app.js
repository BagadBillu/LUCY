// Builds the web server. Kept apart from index.js so the tests can start their own copy.
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { config } from './config.js';
import { openDb } from './db.js';
import { createFundStore } from './fundStore.js';
import { createNews, createTicker } from './feeds.js';
import { createMailer } from './mail.js';
import { EXCHANGES, exchangeFor } from './exchanges/index.js';
import { saveUpload, MAX_BYTES } from './uploads.js';
import * as sec from './security.js';
import { createEngine } from '../../shared/engine/index.js';
import { seedContent } from '../../shared/content/seed.js';
import { pageFor, sitemapPaths } from '../../shared/pages.js';

const WAIT = 'Too many attempts. Please wait a while and try again, or call us.';

export function createServer({ log = console.log, funds: givenFunds, dist = path.resolve(config.serverDir, '../client/dist') } = {}) {
  const db = openDb(config.dataDir);
  if (!db.find('settings', () => true) && !db.all('content').length) seedContent(db);
  const funds = givenFunds || createFundStore({ dataDir: config.dataDir, offline: config.offline, log });
  const engine = createEngine({
    db, funds, log,
    config, exchanges: EXCHANGES, exchangeFor,
    hashPassword: sec.hashPassword, checkPassword: sec.checkPassword, makeToken: sec.makeToken, readToken: sec.readToken, digest: sec.digest,
    randomId: (n) => crypto.randomBytes(n).toString('hex'),
    randomDigits: (n) => String(crypto.randomInt(10 ** (n - 1), 10 ** n)),
    random: () => crypto.randomInt(2 ** 32) / 2 ** 32,
    news: createNews({ offline: config.offline, log }),
    ticker: createTicker({ offline: config.offline, enabled: config.ticker, log }),
    sendMail: createMailer(config.smtp),
  });

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(sec.securityHeaders);

  const uploads = path.join(config.dataDir, 'uploads');
  app.use('/uploads', express.static(uploads, { index: false, dotfiles: 'deny', maxAge: '30d', setHeaders: (res) => res.set('Content-Security-Policy', "default-src 'none'") }), (_req, res) => res.sendStatus(404));

  // ── API ──
  const api = express.Router();
  const everything = sec.createLimiter({ max: 1500, minutes: 5, message: 'Too many requests. Please slow down.' });
  const loginHere = sec.createLimiter({ max: 6, minutes: 15, message: WAIT });      // one account from one place
  const loginFromIp = sec.createLimiter({ max: 40, minutes: 15, message: WAIT });   // many accounts from one place
  const loginToAccount = sec.createLimiter({ max: 60, minutes: 60, message: WAIT }); // one account from many places
  const signUps = sec.createLimiter({ max: 12, minutes: 60, message: WAIT });
  const messages = sec.createLimiter({ max: 15, minutes: 60, message: 'You have sent several messages already. Please call or WhatsApp us instead.' });
  const ip = (req) => req.ip;
  const account = (req) => String(req.body?.username || '').trim().toLowerCase().slice(0, 100);
  // Which replies count towards a limit: wrong passwords for sign-in; for the others
  // everything except a form that was filled in wrongly (400).
  const notTypos = (status) => status !== 400;
  const LIMITED = new Map([
    ['/auth/login', { counts: (status) => status === 401, limits: [[loginHere, (req) => `${ip(req)}|${account(req)}`], [loginFromIp, ip], [loginToAccount, account]] }],
    ['/auth/register', { counts: notTypos, limits: [[signUps, ip]] }],
    ['/auth/setup', { counts: notTypos, limits: [[signUps, ip]] }],
    ['/auth/forgot', { counts: notTypos, limits: [[signUps, ip]] }],
    ['/auth/reset', { counts: notTypos, limits: [[signUps, ip]] }],
    ['/enquiries', { counts: notTypos, limits: [[messages, ip]] }],
  ]);

  api.use((req, res, next) => { res.set('Cache-Control', 'no-store'); if (everything.blocked(req.ip)) return everything.reply(res); everything.hit(req.ip); next(); });
  api.use(sec.sameSiteOnly);

  const signedIn = async (req) => (await engine.handle({ method: 'GET', path: '/auth/me', token: sec.sessionOf(req) })).body.user;
  api.post('/admin/uploads', async (req, res, next) => ((await signedIn(req))?.role === 'admin' ? next() : res.status(403).json({ error: 'Admins only.' })), express.raw({ type: 'image/*', limit: MAX_BYTES }), (req, res) => {
    const out = saveUpload(uploads, req.body);
    res.status(out.status).json(out.body);
  });

  api.use(express.json({ limit: '100kb' }));
  api.post('/auth/logout', (req, res) => { sec.clearSession(req, res); res.json({ ok: true }); });

  api.use(async (req, res) => {
    const address = req.path.length > 1 ? req.path.replace(/\/$/, '') : req.path;
    const rule = req.method === 'POST' ? LIMITED.get(address) : null;
    const limits = (rule?.limits || []).map(([limiter, keyOf]) => [limiter, keyOf(req)]);
    for (const [limiter, key] of limits) if (limiter.blocked(key)) return limiter.reply(res);
    // Counted before the work starts, so many requests at once cannot slip through.
    for (const [limiter, key] of limits) limiter.hit(key);
    const out = await engine.handle({ method: req.method, path: address, query: req.query, body: req.body, token: sec.sessionOf(req) });
    if (rule && !rule.counts(out.status)) for (const [limiter, key] of limits) limiter.forgive(key);
    if (address === '/auth/login' && out.status === 200) loginHere.clear(limits[0][1]);
    if (out.body?.token) {
      sec.setSession(req, res, out.body.token);
      delete out.body.token; // page scripts never see it
    }
    res.status(out.status).json(out.body);
  });
  app.use('/api', api);

  // ── Website ── (built files; while developing, Vite on port 5173 serves the pages)
  const indexFile = path.join(dist, 'index.html');
  app.get('/robots.txt', (_req, res) => res.type('text').send(`User-agent: *\nDisallow: /api/\nDisallow: /admin\nDisallow: /dashboard\nDisallow: /invest\nDisallow: /pay/\nDisallow: /profile\nSitemap: ${config.siteUrl}/sitemap.xml\n`));
  app.get('/sitemap.xml', async (_req, res) => {
    const posts = (await engine.handle({ method: 'GET', path: '/content' })).body.posts;
    const urls = [...sitemapPaths(), ...posts.map((p) => `/${p.slug}`)];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${config.siteUrl}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  });
  app.use(express.static(dist, { index: false, setHeaders: (res, file) => res.set('Cache-Control', /[\\/]assets[\\/]/.test(file) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600') }));

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  app.get('*', async (req, res) => {
    if (path.extname(req.path)) return res.status(404).type('text').send('Not found');
    if (!fs.existsSync(indexFile)) return res.status(503).type('html').send('<h1>The website is not built yet</h1><p>Double-click START-WEBSITE.bat, or run <code>npm run build</code> and refresh this page.</p>');
    // Each page gets its own title and description, so Google and WhatsApp previews are right.
    const { posts } = (await engine.handle({ method: 'GET', path: '/content' })).body;
    const code = /^\/mutual-funds\/(\d+)$/.exec(req.path)?.[1];
    const page = pageFor(req.path, { posts, fund: code && funds.get(code) });
    const image = /^https:/.test(page.image || '') ? page.image : `${config.siteUrl}${page.image || '/images/share.jpg'}`;
    const tags = `<title>${esc(page.title)}</title>\n<meta name="description" content="${esc(page.description)}" />\n<meta property="og:title" content="${esc(page.title)}" />\n<meta property="og:description" content="${esc(page.description)}" />\n<meta property="og:image" content="${esc(image)}" />\n<meta property="og:type" content="website" />\n<link rel="canonical" href="${esc(config.siteUrl + (page.found ? req.path.replace(/(.)\/$/, '$1') : '/'))}" />${page.private || !page.found ? '\n<meta name="robots" content="noindex" />' : ''}`;
    const html = fs.readFileSync(indexFile, 'utf8').replace(/<title>[\s\S]*?<\/title>\s*(<meta name="description"[^>]*>)?/, () => tags);
    res.status(page.found ? 200 : 404).set('Cache-Control', 'no-cache').type('html').send(html);
  });

  app.use((err, req, res, _next) => {
    const status = err.status >= 400 && err.status < 500 ? err.status : 500;
    if (status === 500) log(err);
    const message = err.type === 'entity.too.large' ? 'That file is too large (4 MB at most).' : status === 500 ? 'Something went wrong. Please try again.' : 'The request could not be read.';
    res.status(status).json({ error: message });
  });

  return { app, engine, funds, db };
}
