// Website content, enquiries and the staff/admin panel.
import * as v from '../validate.js';
import { SITE } from '../site.js';
import { istToday } from '../dates.js';
import { round2 } from '../money.js';
import { portfolioOf, investorView } from './investing.js';
import { pageFor } from '../pages.js';
import { fail, need, ROLE_LABEL } from './core.js';

const list = (value, max, each) => (Array.isArray(value) ? value : String(value ?? '').split('\n')).slice(0, max).map(each).filter(Boolean);
export const webUrl = (value) => {
  const t = v.text(value, 500);
  return /^https:\/\/[^\s"'<>\\]+$/i.test(t) ? t : '';
};
// Pictures are either uploaded here (/uploads/…), part of the site (/images/…) or https links.
export const imageUrl = (value) => {
  const t = v.text(value, 500);
  return /^\/(uploads|images)\/[A-Za-z0-9._-]+$/.test(t) ? t : webUrl(t);
};
export const youtubeId = (value) => /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/.exec(String(value || ''))?.[1] || '';
export const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

// What each editable list accepts. Everything is saved as plain text, never as HTML.
const KINDS = {
  team: (b) => { const r = { name: v.text(b.name, 80), role: v.text(b.role, 80), photo: imageUrl(b.photo), about: v.text(b.about, 600) }; need(r.name, 'Enter the person’s name.'); return r; },
  testimonials: (b) => { const r = { name: v.text(b.name, 80), city: v.text(b.city, 60), text: v.text(b.text, 800), photo: imageUrl(b.photo), consent: b.consent === true }; need(r.name && r.text, 'Enter the client’s name and what they said.'); need(r.consent, 'Please confirm that this is a real client who agreed to be quoted.'); return r; },
  gallery: (b) => { const r = { title: v.text(b.title, 100), category: v.text(b.category, 40) || 'General', image: imageUrl(b.image) }; need(r.image, 'Add a picture.'); return r; },
  videos: (b) => { const r = { title: v.text(b.title, 100), category: v.text(b.category, 40) || 'General', youtube: youtubeId(b.youtube) || v.text(b.youtube, 11) }; need(/^[A-Za-z0-9_-]{11}$/.test(r.youtube), 'Paste a YouTube link.'); need(r.title, 'Enter a title.'); return r; },
  posts: (b) => { const r = { title: v.text(b.title, 160), category: v.text(b.category, 40) || 'Finance', date: /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : istToday(), image: imageUrl(b.image), summary: v.text(b.summary, 400), body: v.text(b.body, 30000), lang: b.lang === 'hi' ? 'hi' : 'en' }; need(r.title && r.body, 'Enter a title and the article.'); r.summary ||= r.body.replace(/[#*>-]/g, '').slice(0, 220).trim(); return r; },
};

export function officeRoutes(ctx, on) {
  const { db } = ctx;
  const admin = { auth: true, roles: ['admin'] };
  const staff = { auth: true, roles: ['admin', 'employee', 'broker', 'branch', 'rm'] };

  // ── Website settings ── saved values sit on top of the defaults in shared/site.js
  ctx.settings = () => ({ ...SITE, ...(db.find('settings', () => true)?.values || {}) });
  const publicSettings = () => { const { name, arns, email, phones, whatsapp, address, stats, social, grievance, amcs, insurers, broker, since } = ctx.settings(); return { name, arns, email, phones, whatsapp, address, stats, social, grievance, amcs, insurers, broker, since }; };

  on('POST', '/admin/settings', ({ user, body: b }) => {
    const phones = list(b.phones, 4, (p) => { const m = v.mobile(p); return m && `+91${m}`; });
    const arns = (Array.isArray(b.arns) ? b.arns : []).slice(0, 5).map((a) => ({ arn: v.text(a.arn, 20).toUpperCase().replace(/^(?:ARN)?[\s-]*(\d+)$/, 'ARN-$1'), holder: v.text(a.holder, 100), from: v.text(a.from, 10), till: v.text(a.till, 10) })).filter((a) => a.arn);
    need(arns.length && arns.every((a) => /^ARN-\d{1,7}$/.test(a.arn)), 'Enter at least one ARN, for example ARN-361392.');
    need(arns.every((a) => a.from && a.till && a.from < a.till), 'Enter the "valid from" and "valid till" dates of every ARN.');
    need(phones.length, 'Enter at least one valid mobile number.');
    const email = v.email(b.email); need(email, 'Enter a valid email address.');
    const name = v.text(b.name, 80); need(name, 'Enter the business name.');
    need(!/advis[eo]r|wealth manager|consultant/i.test(name), 'AMFI does not allow a distributor’s name to include adviser, wealth manager or consultant.');
    const values = {
      name, arns, phones, email,
      whatsapp: v.mobile(b.whatsapp) ? `91${v.mobile(b.whatsapp)}` : phones[0].slice(1),
      address: v.text(b.address, 250) || SITE.address,
      since: Number(b.since) >= 1900 && Number(b.since) <= Number(ctx.today().slice(0, 4)) ? Number(b.since) : SITE.since,
      stats: (Array.isArray(b.stats) ? b.stats : []).slice(0, 4).map((s) => ({ value: v.text(s.value, 20), label: v.text(s.label, 50) })).filter((s) => s.value && s.label),
      social: Object.fromEntries(['facebook', 'instagram', 'linkedin', 'x'].map((k) => [k, webUrl(b.social?.[k])])),
      grievance: { officer: v.text(b.grievance?.officer, 80), hours: v.text(b.grievance?.hours, 40) || SITE.grievance.hours },
      amcs: list(b.amcs, 80, (x) => v.text(x, 80)), insurers: list(b.insurers, 80, (x) => v.text(x, 80)),
      broker: { name: v.text(b.broker?.name, 80), url: webUrl(b.broker?.url), sebiReg: v.text(b.broker?.sebiReg, 40) },
    };
    const row = db.find('settings', () => true);
    if (row) db.update('settings', row.id, { values }); else db.insert('settings', { values });
    ctx.audit(user.id, 'Changed website settings');
    return { site: publicSettings() };
  }, admin);

  // ── Content ──
  const items = (kind) => db.all('content', (c) => c.kind === kind);
  const byDate = (a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1);
  const openPosts = () => items('posts').filter((p) => p.date <= ctx.today()).sort(byDate);
  const show = ({ kind, createdAt, updatedAt, consent, ...c }) => c;
  on('GET', '/content', () => ({
    site: publicSettings(),
    team: items('team').map(show), testimonials: items('testimonials').map(show), gallery: items('gallery').map(show), videos: items('videos').map(show),
    posts: openPosts().map(({ body, ...p }) => show(p)),
  }));
  on('GET', '/posts/:slug', ({ params }) => ({ post: show(openPosts().find((p) => p.slug === params.slug) || fail(404, 'Article not found.')) }));
  on('GET', '/admin/content', () => Object.fromEntries(Object.keys(KINDS).map((k) => [k, items(k).map(({ kind, ...c }) => c)])), admin);
  const kindOf = (k) => (Object.hasOwn(KINDS, k) ? KINDS[k] : fail(404, 'Not found.'));
  function freeSlug(title, id) {
    const start = slugify(title) || 'article';
    // An article may not take the address of a page or folder of the website.
    const taken = (slug) => pageFor(`/${slug}`).found || /^(api|assets|files|images|uploads|pay|mutual-funds|tools|performance|index-html)$/.test(slug) || db.find('content', (c) => c.kind === 'posts' && c.slug === slug && c.id !== id);
    let slug = start;
    for (let n = 2; taken(slug); n++) slug = `${start}-${n}`;
    return slug;
  }
  on('POST', '/admin/content/:kind', ({ user, params, body }) => {
    const row = kindOf(params.kind)(body);
    if (params.kind === 'posts') row.slug = freeSlug(row.title);
    if (items(params.kind).length >= 500) fail(400, 'This list is full. Please delete something first.');
    const saved = db.insert('content', { kind: params.kind, ...row });
    ctx.audit(user.id, `Added to ${params.kind}`, row.name || row.title);
    return { status: 201, body: { item: saved } };
  }, admin);
  on('POST', '/admin/content/:kind/:id', ({ user, params, body }) => {
    const old = db.find('content', (c) => c.id === params.id && c.kind === params.kind) || fail(404, 'Not found.');
    const row = kindOf(params.kind)(body); // a post keeps its web address when the title changes
    ctx.audit(user.id, `Changed ${params.kind}`, row.name || row.title);
    return { item: db.update('content', old.id, row) };
  }, admin);
  on('POST', '/admin/content/:kind/:id/delete', ({ user, params }) => {
    const old = db.find('content', (c) => c.id === params.id && c.kind === params.kind) || fail(404, 'Not found.');
    db.removeWhere('content', (c) => c.id === old.id);
    ctx.audit(user.id, `Deleted from ${params.kind}`, old.name || old.title);
    return { ok: true };
  }, admin);

  // ── Enquiries ──
  on('GET', '/captcha', () => ctx.captcha.create());
  on('POST', '/enquiries', async ({ body: b, user }) => {
    if (b.website) return { ok: true }; // hidden box that only spam programs fill in
    const kind = ['contact', 'goal', 'service', 'feedback', 'grievance', 'health'].includes(b.kind) ? b.kind : 'contact';
    const name = v.text(b.name, 100); need(name.length >= 2, 'Please enter your name.');
    const phone = v.mobile(b.phone); need(phone, 'Please enter a valid 10-digit mobile number.');
    const email = v.text(b.email) ? v.email(b.email) : ''; need(email !== null, 'Please enter a valid email address.');
    if (kind === 'grievance') need(v.text(b.message).length >= 10, 'Please describe your complaint.');
    if (!(await ctx.captcha.verify(b.captchaId, b.captcha))) fail(400, 'The picture code did not match. Please try the new one.', { captcha: true });
    const row = db.insert('enquiries', { kind, userId: user?.id || null, name, phone, email, service: v.text(b.service, 80) || 'General', message: v.text(b.message, 2000), status: 'NEW', ref: `AMP${ctx.today().replace(/-/g, '').slice(2)}${ctx.randomDigits(4)}` });
    if (ctx.sendMail) ctx.sendMail({ to: ctx.settings().email, subject: `Website enquiry: ${row.service}`, text: `${row.name}\n${row.phone}\n${row.email}\n\n${row.message}` }).catch((e) => ctx.log?.('Mail failed:', e.message));
    return { status: 201, body: { ok: true, ref: row.ref } };
  }, { optionalAuth: true });

  // ── Staff panel ── Admins and employees see every client. Brokers, branches and RMs
  // see only the clients the admin has assigned to them.
  const seesAll = (u) => ['admin', 'employee'].includes(u.role);
  const clientsFor = (u) => db.all('users', (c) => c.role === 'client' && (seesAll(u) || c.managerId === u.id));

  on('GET', '/admin/summary', ({ user }) => {
    const clients = clientsFor(user);
    const ids = new Set(clients.map((c) => c.id));
    const nameOf = Object.fromEntries(db.all('users').map((u) => [u.id, u.name]));
    const orders = db.all('orders', (o) => ids.has(o.userId));
    const byClient = new Map(clients.map((c) => [c.id, []]));
    for (const o of orders) byClient.get(o.userId).push(o);
    const profiles = new Set(db.all('investors').map((i) => i.userId));
    const sips = db.all('sips', (s) => ids.has(s.userId));
    const rows = clients.map((c) => {
      const t = portfolioOf(ctx, c.id, byClient.get(c.id)).totals;
      return { id: c.id, name: c.name, email: c.email, mobile: c.mobile, pan: v.maskPan(c.pan), joined: c.createdAt, profileDone: profiles.has(c.id), manager: nameOf[c.managerId] || '', managerId: c.managerId || '', disabled: !!c.disabled, invested: t.invested, value: t.value };
    });
    const live = sips.filter((s) => s.status === 'ACTIVE');
    const enquiries = db.all('enquiries', (e) => seesAll(user) || ids.has(e.userId));
    return {
      totals: { clients: rows.length, profiles: rows.filter((r) => r.profileDone).length, aum: round2(rows.reduce((s, r) => s + r.value, 0)), invested: round2(rows.reduce((s, r) => s + r.invested, 0)), activeSips: live.length, sipBook: live.reduce((s, x) => s + x.amount, 0), newEnquiries: enquiries.filter((e) => e.status === 'NEW').length },
      clients: rows.reverse(),
      orders: orders.map((o) => ({ ...o, clientName: nameOf[o.userId] })).reverse().slice(0, 1000),
      sips: sips.map((s) => ({ ...s, clientName: nameOf[s.userId] })).reverse().slice(0, 1000),
      enquiries: [...enquiries].reverse().slice(0, 1000),
      events: user.role === 'admin' ? db.all('events').slice(-200).reverse().map((e) => ({ at: e.createdAt, who: nameOf[e.userId] || '—', action: e.action, detail: e.detail })) : [],
      mode: ctx.config.exchangeMode, roleLabels: ROLE_LABEL,
    };
  }, staff);

  on('GET', '/admin/clients/:id', ({ user, params }) => {
    const c = clientsFor(user).find((x) => x.id === params.id) || fail(404, 'Client not found.');
    const p = portfolioOf(ctx, c.id);
    return {
      client: { id: c.id, name: c.name, email: c.email, mobile: c.mobile, pan: v.maskPan(c.pan), joined: c.createdAt },
      investor: investorView(db.find('investors', (i) => i.userId === c.id)),
      totals: p.totals, holdings: p.holdings.map(({ flows, sales, ...h }) => h),
      orders: db.all('orders', (o) => o.userId === c.id).reverse(), sips: db.all('sips', (s) => s.userId === c.id).reverse(),
    };
  }, staff);

  on('POST', '/admin/enquiries/:id', ({ user, params, body }) => {
    const ids = new Set(clientsFor(user).map((c) => c.id));
    const e = db.find('enquiries', (x) => x.id === params.id && (seesAll(user) || ids.has(x.userId))) || fail(404, 'Not found.');
    need(['NEW', 'CONTACTED', 'CLOSED'].includes(body.status), 'Choose a status.');
    ctx.audit(user.id, `Marked enquiry ${body.status.toLowerCase()}`, e.name);
    return { enquiry: db.update('enquiries', e.id, { status: body.status }) };
  }, staff);
}
