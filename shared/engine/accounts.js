// Sign up, sign in, passwords and staff accounts.
import * as v from '../validate.js';
import { fail, need, ROLES, ROLE_LABEL } from './core.js';

export const publicUser = (u) => u && ({ id: u.id, name: u.name, email: u.email, mobile: u.mobile, pan: v.maskPan(u.pan), role: u.role, createdAt: u.createdAt });

export function accountRoutes(ctx, on) {
  const { db } = ctx;
  const byLogin = (name) => {
    const mail = v.email(name);
    const phone = mail ? null : v.mobile(name);
    return db.find('users', (u) => (mail ? u.email === mail : phone ? u.mobile === phone : false));
  };
  const session = (user) => ({ token: ctx.makeToken({ sub: user.id, v: user.tokenVersion || 0 }), user: publicUser(user) });

  function readPerson(b) {
    const name = v.text(b.name, 100);
    need(name.length >= 2, 'Please enter your full name.');
    const email = v.email(b.email);
    need(email, 'Please enter a valid email address.');
    const mobile = v.mobile(b.mobile);
    need(mobile, 'Please enter a valid 10-digit mobile number.');
    const problem = v.passwordProblem(b.password, { email, name });
    need(!problem, problem);
    return { name, email, mobile };
  }
  async function createUser(b, extra) {
    const person = readPerson(b);
    const passwordHash = await ctx.hashPassword(b.password);
    // Checked after the (slow) hashing, immediately before saving, so two sign-ups with
    // the same details can never both succeed.
    const clash = db.find('users', (u) => u.email === person.email || u.mobile === person.mobile || (extra.pan && u.pan === extra.pan));
    if (clash) fail(409, 'An account already exists with these details. Please sign in, or use "Forgot Password".');
    return db.insert('users', { ...person, passwordHash, tokenVersion: 0, ...extra });
  }

  on('POST', '/auth/register', async ({ body }) => {
    const pan = v.pan(body.pan);
    need(pan, 'Please enter a valid PAN, for example ABCPE1234F. (Companies and trusts: please contact us.)');
    need(body.terms === true, 'Please accept the Terms & Conditions and Privacy Policy.');
    // Sign-up always makes a client. Staff and admin accounts are made by the admin only.
    const user = await createUser(body, { pan, role: 'client' });
    ctx.audit(user.id, 'Signed up');
    return { status: 201, body: session(user) };
  });

  on('POST', '/auth/login', async ({ body }) => {
    const role = ROLES.includes(body.role) ? body.role : 'client';
    const user = byLogin(body.username);
    const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
    // An unknown user takes as long as a wrong password, so accounts cannot be guessed.
    const ok = await ctx.checkPassword(password, user?.passwordHash || null);
    if (!user || !ok) {
      if (user) ctx.audit(user.id, 'Failed sign-in');
      fail(401, 'Incorrect username or password.');
    }
    if (user.disabled) fail(403, 'This account is switched off. Please contact us.');
    if (user.role !== role) fail(403, `This is ${/^[aeiou]/i.test(ROLE_LABEL[user.role]) ? 'an' : 'a'} ${ROLE_LABEL[user.role]} account. Choose "${ROLE_LABEL[user.role]}" above and sign in again.`, { role: user.role });
    ctx.audit(user.id, 'Signed in');
    return session(user);
  });

  // Visitors get { user: null }, not an error: every page asks this once.
  on('GET', '/auth/me', ({ user }) => ({ user: publicUser(user) || null }), { optionalAuth: true });

  on('POST', '/auth/password', async ({ user, body }) => {
    if (!(await ctx.checkPassword(String(body.current ?? '').slice(0, 200), user.passwordHash))) fail(400, 'Your current password is not correct.');
    const problem = v.passwordProblem(body.password, user);
    need(!problem, problem);
    const passwordHash = await ctx.hashPassword(body.password);
    const saved = db.update('users', user.id, { passwordHash, tokenVersion: (user.tokenVersion || 0) + 1 });
    ctx.audit(user.id, 'Changed password');
    return session(saved); // every other device is signed out; this one stays in
  }, { auth: true });

  // ── Forgotten password ──
  // With email set up the link is mailed. Without it the request appears in the admin
  // panel, where the owner creates a link and sends it to the client.
  async function newResetLink(user) {
    const raw = ctx.randomId(24);
    db.removeWhere('resets', (r) => r.userId === user.id);
    db.insert('resets', { userId: user.id, tokenHash: await ctx.digest(raw), expires: ctx.now() + 60 * 60 * 1000 });
    return `${ctx.config.siteUrl}/reset-password?token=${raw}`;
  }
  on('POST', '/auth/forgot', async ({ body }) => {
    const user = byLogin(body.username);
    if (user && !user.disabled) {
      if (ctx.sendMail) {
        const link = await newResetLink(user);
        await ctx.sendMail({ to: user.email, subject: 'Reset your password', text: `Hello ${user.name},\n\nOpen this link within one hour to choose a new password:\n${link}\n\nIf you did not ask for this, you can ignore this email.` }).catch((e) => ctx.log?.('Mail failed:', e.message));
      } else if (!db.find('enquiries', (e) => e.kind === 'password' && e.userId === user.id && e.status === 'NEW')) {
        db.insert('enquiries', { kind: 'password', userId: user.id, name: user.name, phone: user.mobile, email: user.email, service: 'Password reset', message: 'Client asked for a password reset link.', status: 'NEW' });
      }
    }
    return { message: ctx.sendMail ? 'If an account exists with these details, we have emailed a reset link. It works for one hour.' : 'If an account exists with these details, our team will send you a reset link shortly.' };
  });
  on('POST', '/auth/reset', async ({ body }) => {
    const hash = await ctx.digest(String(body.token ?? '').slice(0, 200));
    const row = db.find('resets', (r) => r.tokenHash === hash);
    if (!row || row.expires < ctx.now()) fail(400, 'This link has expired. Please ask for a new one.');
    const user = db.find('users', (u) => u.id === row.userId);
    if (!user || user.disabled) fail(400, 'This link has expired. Please ask for a new one.');
    const problem = v.passwordProblem(body.password, user);
    need(!problem, problem);
    db.removeWhere('resets', (r) => r.userId === user.id); // a link works once
    const passwordHash = await ctx.hashPassword(body.password);
    db.update('users', user.id, { passwordHash, tokenVersion: (user.tokenVersion || 0) + 1 });
    ctx.audit(user.id, 'Reset password');
    return { message: 'Your password has been changed. Please sign in.', role: user.role };
  });

  // ── First admin ── the code is shown only in the server's own window.
  on('GET', '/auth/setup', () => ({ needed: !db.find('users', (u) => u.role === 'admin') }));
  on('POST', '/auth/setup', async ({ body }) => {
    if (db.find('users', (u) => u.role === 'admin')) fail(403, 'The admin account already exists.');
    if (!ctx.config.setupCode || String(body.code ?? '') !== ctx.config.setupCode) fail(403, 'That setup code is not right. Copy it from the black server window.');
    const user = await createUser(body, { role: 'admin' });
    ctx.audit(user.id, 'Created the first admin account');
    return { status: 201, body: session(user) };
  });

  // ── Staff (admin only) ──
  const staff = { auth: true, roles: ['admin'] };
  on('GET', '/admin/staff', () => ({ staff: db.all('users', (u) => u.role !== 'client').map((u) => ({ ...publicUser(u), disabled: !!u.disabled, clients: db.all('users', (c) => c.managerId === u.id).length })) }), staff);
  on('POST', '/admin/staff', async ({ user, body }) => {
    need(ROLES.includes(body.role) && body.role !== 'client', 'Choose what kind of account this is.');
    const made = await createUser(body, { role: body.role });
    ctx.audit(user.id, 'Created staff account', `${made.email} (${made.role})`);
    return { status: 201, body: { user: publicUser(made) } };
  }, staff);
  on('POST', '/admin/users/:id/disable', ({ user, params, body }) => {
    const target = db.find('users', (u) => u.id === params.id) || fail(404, 'Account not found.');
    if (target.id === user.id) fail(400, 'You cannot switch off your own account.');
    const disabled = body.disabled === true;
    db.update('users', target.id, { disabled, tokenVersion: (target.tokenVersion || 0) + 1 });
    ctx.audit(user.id, disabled ? 'Switched off account' : 'Switched on account', target.email);
    return { ok: true, disabled };
  }, staff);
  on('POST', '/admin/users/:id/reset-link', async ({ user, params }) => {
    const target = db.find('users', (u) => u.id === params.id && !u.disabled) || fail(404, 'Account not found.');
    const link = await newResetLink(target);
    ctx.audit(user.id, 'Created password reset link', target.email);
    return { link, name: target.name, mobile: target.mobile };
  }, staff);
  on('POST', '/admin/users/:id/manager', ({ user, params, body }) => {
    const client = db.find('users', (u) => u.id === params.id && u.role === 'client') || fail(404, 'Client not found.');
    const manager = body.managerId ? db.find('users', (u) => u.id === body.managerId && u.role !== 'client') || fail(400, 'Choose a staff member.') : null;
    db.update('users', client.id, { managerId: manager?.id || null });
    ctx.audit(user.id, 'Assigned client', `${client.email} → ${manager?.email || 'nobody'}`);
    return { ok: true };
  }, staff);
}
