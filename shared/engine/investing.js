// Investor profile, auto-debit mandates, purchases, SIPs, redemptions and the portfolio.
import * as v from '../validate.js';
import { addMonths, firstSipDate, sipDatesDue } from '../dates.js';
import { floor3, round2, round3, rupees, splitPurchase } from '../money.js';
import { holdingFor, portfolioTotals, unitsAvailable } from '../portfolio.js';
import { fail, need } from './core.js';

export const LIMITS = {
  minLumpsum: 100, minSip: 100, maxOrder: 10000000, minMandate: 500, maxMandate: 1000000, minRedeem: 100,
  sipGapDays: 10,        // time the bank needs to approve a new auto-debit mandate
  payWithinHours: 24,    // unpaid orders lapse after this
};
const RELATIONS = ['Spouse', 'Father', 'Mother', 'Son', 'Daughter', 'Brother', 'Sister', 'Other'];
const OCCUPATIONS = ['Salaried', 'Business', 'Professional', 'Agriculture', 'Homemaker', 'Student', 'Retired', 'Other'];
const INCOMES = ['Below ₹1 lakh', '₹1 – 5 lakh', '₹5 – 10 lakh', '₹10 – 25 lakh', '₹25 lakh – 1 crore', 'Above ₹1 crore'];
export const PROFILE_CHOICES = { RELATIONS, OCCUPATIONS, INCOMES };

// A mutual fund order gets the NAV of the working day on which the money reaches the
// fund before the cut-off time: 3:00 pm, or 1:30 pm for liquid and overnight funds.
export function cutOff(categoryKey) {
  return ['liquid', 'overnight'].includes(categoryKey) ? { time: '1:30 PM', rule: 'the NAV of the day before' } : { time: '3:00 PM', rule: 'that day’s NAV' };
}

const isElss = (o) => o.category === 'elss';
const BOUGHT = (o) => o.status === 'ALLOTTED' && o.type !== 'REDEMPTION';
const SOLD = (o) => o.type === 'REDEMPTION' && ['PROCESSING', 'PAID'].includes(o.status);

// Orders -> the simple BUY/SELL rows the portfolio maths works on.
export function txnsOf(orders) {
  return orders.filter((o) => BOUGHT(o) || SOLD(o)).map((o) => ({ id: o.id, type: SOLD(o) ? 'SELL' : 'BUY', date: o.navDate, units: o.units, amount: o.amount, nav: o.nav }));
}

export function portfolioOf(ctx, userId, orders = ctx.db.all('orders', (o) => o.userId === userId)) {
  const groups = new Map();
  for (const o of orders.filter((x) => BOUGHT(x) || SOLD(x))) groups.set(o.schemeCode, [...(groups.get(o.schemeCode) || []), o]);
  const today = ctx.today();
  const holdings = [...groups].map(([code, list]) => {
    const latest = ctx.funds.latest(code);
    const h = holdingFor(txnsOf(list), { nav: latest?.nav ?? null, prevNav: latest?.prev ?? null, isElss: isElss(list[0]), today });
    return { schemeCode: code, schemeName: list[0].schemeName, category: list[0].category, nav: latest?.nav ?? null, navDate: latest?.date ?? null, ...h };
  });
  const totals = portfolioTotals(holdings, today);
  return { totals, holdings: holdings.filter((h) => h.units > 0).sort((a, b) => (b.value ?? 0) - (a.value ?? 0)), sales: holdings.flatMap((h) => h.sales.map((s) => ({ ...s, schemeName: h.schemeName }))).sort((a, b) => (a.sellDate < b.sellDate ? 1 : -1)) };
}
const slim = ({ flows, sales, ...h }) => h;

export function investorView(inv) {
  if (!inv) return null;
  const { bankAccount, taxId, ...rest } = inv;
  return { ...rest, pan: v.maskPan(inv.pan), bankAccountMasked: v.maskTail(bankAccount) };
}

export function investingRoutes(ctx, on) {
  const { db } = ctx;
  const client = { auth: true, roles: ['client'] };
  const investorOf = (userId) => db.find('investors', (i) => i.userId === userId);
  const mine = (table, user, id) => db.find(table, (r) => r.id === id && r.userId === user.id) || fail(404, 'Not found.');
  const exchangeName = (x) => (ctx.exchanges.includes(x) ? x : ctx.config.defaultExchange);

  // ── Profile ──
  on('GET', '/investor', ({ user }) => ({ investor: investorView(investorOf(user.id)), mandates: db.all('mandates', (m) => m.userId === user.id).map((m) => ({ ...m, used: usedLimit(m) })).reverse() }), client);

  on('POST', '/investor', ({ user, body: b }) => ctx.withLock(user.id, async () => {
    const old = investorOf(user.id);
    const today = ctx.today();
    const errors = {};
    const check = (field, value, message) => { if (!value) errors[field] = message; return value; };

    const fullName = v.text(b.fullName, 100);
    check('fullName', fullName.length >= 2, 'Enter your name as on your PAN card.');
    const dob = check('dob', v.dob(b.dob, today), 'Enter your date of birth.');
    if (dob && !v.isAdult(dob, today)) errors.dob = 'You must be 18 or older. For a child’s investment, please contact us.';
    const nri = b.taxStatus === 'NRI';
    const country = nri ? v.text(b.country, 60) : 'India';
    const taxId = nri ? v.text(b.taxId, 40) : '';
    if (nri) {
      check('country', country.length >= 2 && !/^india$/i.test(country), 'Enter the country where you pay tax.');
      check('taxId', taxId.length >= 3 || old?.taxId, 'Enter your tax identification number in that country.');
    }
    const occupation = check('occupation', OCCUPATIONS.includes(b.occupation) && b.occupation, 'Choose your occupation.');
    const income = check('income', INCOMES.includes(b.income) && b.income, 'Choose your yearly income.');
    const address = v.text(b.address, 200);
    check('address', address.length >= 5, 'Enter your address.');
    const city = v.text(b.city, 60);
    check('city', city.length >= 2, 'Enter your city.');
    const state = v.text(b.state, 60);
    check('state', state.length >= 2, 'Enter your state.');
    const pincode = nri ? v.text(b.pincode, 12) : v.pincode(b.pincode);
    check('pincode', pincode, 'Enter a valid PIN code.');

    // The bank account number is never sent back to the browser. Leaving it blank on a
    // later edit keeps the saved one, as long as the IFSC is not being changed.
    const ifsc = check('ifsc', v.ifsc(b.ifsc), 'Enter a valid IFSC, for example SBIN0001234.');
    const typed = v.text(b.bankAccount, 30);
    const bankAccount = typed ? v.accountNumber(typed) : old && ifsc === old.ifsc ? old.bankAccount : null;
    check('bankAccount', bankAccount, typed ? 'Account number should be 9 to 18 digits.' : 'Enter your bank account number.');
    const types = nri ? ['NRE', 'NRO'] : ['Savings', 'Current'];
    const accountType = check('accountType', types.includes(b.accountType) && b.accountType, `Choose ${types.join(' or ')}.`);

    const nomineeOptOut = b.nomineeOptOut === true;
    const nomineeName = nomineeOptOut ? '' : v.text(b.nomineeName, 100);
    const nomineeRelation = nomineeOptOut ? '' : RELATIONS.includes(b.nomineeRelation) ? b.nomineeRelation : '';
    if (!nomineeOptOut) {
      check('nomineeName', nomineeName.length >= 2, 'Enter your nominee’s name, or choose not to add one.');
      check('nomineeRelation', nomineeRelation, 'Choose how the nominee is related to you.');
    }
    check('fatca', b.fatca === true, 'Please confirm the tax declaration.');
    check('kyc', b.kyc === true, 'Please confirm your KYC.');
    if (Object.keys(errors).length) fail(400, Object.values(errors)[0], { fields: errors });

    // PAN comes from sign-up and cannot be changed here.
    if (!user.pan) fail(400, 'Your account has no PAN. Please contact us.');
    const profile = { userId: user.id, pan: user.pan, fullName, dob, taxStatus: nri ? 'NRI' : 'Resident', country, taxId: nri ? taxId || old?.taxId || '' : '', occupation, income, address, city, state, pincode, bankAccount, ifsc, accountType, nomineeName, nomineeRelation, nomineeOptOut, fatca: true, kyc: true };

    const registrations = {};
    for (const name of ctx.exchanges) registrations[name] = await ctx.exchangeFor(name).registerClient({ ...profile, email: user.email, mobile: user.mobile });
    const saved = old ? db.update('investors', old.id, { ...profile, registrations }) : db.insert('investors', { ...profile, registrations });
    ctx.audit(user.id, old ? 'Changed investor profile' : 'Completed investor profile');
    return { investor: investorView(saved) };
  }), client);

  // ── Auto-debit mandates ──
  // One mandate can serve several SIPs, but together they must stay within its limit.
  const liveSips = (m) => db.all('sips', (s) => s.mandate === m.id && ['ACTIVE', 'PAUSED'].includes(s.status));
  const usedLimit = (m) => liveSips(m).reduce((sum, s) => sum + s.amount, 0);

  on('POST', '/investor/mandates', ({ user, body }) => ctx.withLock(user.id, async () => {
    const inv = investorOf(user.id) || fail(400, 'Complete your investor profile first.', { needProfile: true });
    const maxAmount = Number(body.maxAmount);
    need(Number.isInteger(maxAmount) && maxAmount >= LIMITS.minMandate && maxAmount <= LIMITS.maxMandate, `The monthly limit must be between ${rupees(LIMITS.minMandate)} and ${rupees(LIMITS.maxMandate)}.`);
    const exchange = exchangeName(body.exchange);
    const r = await ctx.exchangeFor(exchange).registerMandate(inv, { maxAmount });
    const m = db.insert('mandates', { userId: user.id, exchange, maxAmount, bank: `${inv.ifsc} · ${v.maskTail(inv.bankAccount)}`, ...r });
    ctx.audit(user.id, 'Set up auto-debit', `${rupees(maxAmount)} on ${exchange}`);
    return { status: 201, body: { mandate: { ...m, used: 0 } } };
  }), client);
  on('POST', '/investor/mandates/:id/cancel', ({ user, params }) => ctx.withLock(user.id, async () => {
    const m = mine('mandates', user, params.id);
    if (liveSips(m).length) fail(400, 'Stop the SIPs that use this auto-debit first.');
    if (m.status !== 'CANCELLED') db.update('mandates', m.id, { ...(await ctx.exchangeFor(m.exchange).cancelMandate({ mandate: m })), status: 'CANCELLED' });
    ctx.audit(user.id, 'Cancelled auto-debit', m.mandateId);
    return { ok: true };
  }), client);

  // ── Orders ──
  function expireUnpaid(userId) {
    const cutoff = ctx.now() - LIMITS.payWithinHours * 3600000;
    for (const o of db.all('orders', (x) => x.userId === userId && x.status === 'PAYMENT_PENDING' && Date.parse(x.createdAt) < cutoff)) db.update('orders', o.id, { status: 'EXPIRED' });
  }
  function base(user, fund, exchange) {
    const arn = ctx.settings().arns[0];
    return { userId: user.id, exchange, schemeCode: fund.code, schemeName: fund.name, category: fund.cat, plan: 'Regular', option: 'Growth', arn: arn.arn, euin: ctx.config.euin || '', mode: ctx.config.exchangeMode };
  }
  // The same request sent twice (double click, slow network) returns the first order.
  const repeat = (user, body) => {
    const key = v.text(body.requestId, 60);
    return { key, order: key && db.find('orders', (o) => o.userId === user.id && o.requestId === key), sip: key && db.find('sips', (s) => s.userId === user.id && s.requestId === key) };
  };
  const wholeRupees = (x) => ((typeof x === 'number' && Number.isInteger(x)) || (typeof x === 'string' && /^\d{1,12}$/.test(x)) ? Number(x) : null);

  on('POST', '/orders', ({ user, body }) => ctx.withLock(user.id, async () => {
    const seen = repeat(user, body);
    if (seen.order) return { order: seen.order };
    if (seen.sip) return { sip: seen.sip };
    const inv = investorOf(user.id) || fail(400, 'Complete your investor profile first.', { needProfile: true });
    const sip = body.type === 'SIP';
    need(sip || body.type === 'LUMPSUM', 'Choose SIP or Lumpsum.');
    // The fund is looked up here, never taken from the browser: only open-ended Regular
    // Growth plans on our list can be bought.
    const fund = ctx.funds.get(String(body.schemeCode ?? '')) || fail(400, 'This fund cannot be bought here. Please choose one from the list.');
    const amount = wholeRupees(body.amount);
    const min = sip ? LIMITS.minSip : Math.max(LIMITS.minLumpsum, fund.min || 0);
    need(amount !== null, 'Enter the amount in whole rupees.');
    need(amount >= min, `The minimum for ${sip ? 'a SIP' : 'this fund'} is ${rupees(min)}.`);
    need(amount <= LIMITS.maxOrder, `For more than ${rupees(LIMITS.maxOrder)}, please contact us.`);
    need(body.accept === true, 'Please read and accept the declaration.');
    const exchange = exchangeName(body.exchange);

    if (!sip) {
      const order = db.insert('orders', { ...base(user, fund, exchange), type: 'LUMPSUM', requestId: seen.key, amount, ...splitPurchase(amount), status: 'CREATED' });
      try {
        const r = await ctx.exchangeFor(exchange).placeLumpsum({ orderId: order.id, investor: inv, order });
        ctx.audit(user.id, 'Placed lumpsum order', `${fund.name} ${rupees(amount)}`);
        return { status: 201, body: { order: db.update('orders', order.id, r) } };
      } catch (e) {
        db.update('orders', order.id, { status: 'FAILED', note: e.message, requestId: '' });
        throw e;
      }
    }

    const sipDay = Number(body.sipDay);
    need(Number.isInteger(sipDay) && sipDay >= 1 && sipDay <= 28, 'Choose a SIP date between 1 and 28.');
    const instalments = body.instalments === undefined || body.instalments === null || body.instalments === '' ? null : Number(body.instalments);
    need(instalments === null || (Number.isInteger(instalments) && instalments >= 6 && instalments <= 480), 'Choose between 6 and 480 monthly instalments, or "until I stop".');
    const mandates = db.all('mandates', (m) => m.userId === user.id && m.exchange === exchange && m.status === 'APPROVED');
    const mandate = mandates.find((m) => m.maxAmount - usedLimit(m) >= amount);
    if (!mandate) {
      fail(400, mandates.length
        ? `Your auto-debit limit on ${exchange} is not enough for all your SIPs together. Set up another one of at least ${rupees(amount)} a month.`
        : `Set up auto-debit on ${exchange} of at least ${rupees(amount)} a month first.`, { needMandate: true });
    }
    const startDate = firstSipDate(sipDay, ctx.today(), LIMITS.sipGapDays);
    const row = db.insert('sips', { ...base(user, fund, exchange), type: 'SIP', requestId: seen.key, amount, sipDay, instalments, startDate, lastDue: null, done: 0, mandate: mandate.id, mandateId: mandate.mandateId, status: 'CREATED' });
    try {
      const r = await ctx.exchangeFor(exchange).registerSip({ investor: inv, sip: row, mandate });
      ctx.audit(user.id, 'Started SIP', `${fund.name} ${rupees(amount)} on day ${sipDay}`);
      return { status: 201, body: { sip: db.update('sips', row.id, r) } };
    } catch (e) {
      db.update('sips', row.id, { status: 'FAILED', note: e.message, requestId: '' });
      throw e;
    }
  }), client);

  on('GET', '/orders/:id', ({ user, params }) => { expireUnpaid(user.id); return { order: mine('orders', user, params.id) }; }, client);

  on('POST', '/orders/:id/cancel', ({ user, params }) => ctx.withLock(user.id, async () => {
    const o = mine('orders', user, params.id);
    if (o.status !== 'PAYMENT_PENDING') fail(400, 'This order can no longer be cancelled.');
    if (ctx.config.exchangeMode === 'live') await ctx.exchangeFor(o.exchange).cancelOrder({ order: o });
    ctx.audit(user.id, 'Cancelled order', o.id);
    return { order: db.update('orders', o.id, { status: 'CANCELLED' }) };
  }), client);

  function allot(order, nav) {
    return db.update('orders', order.id, { status: 'ALLOTTED', nav: nav.nav, navDate: nav.date, units: floor3(order.net / nav.nav) });
  }
  const sandboxOnly = () => { if (ctx.config.exchangeMode !== 'mock') fail(404, 'Not available.'); };

  // Practice mode only: stands in for the exchange's own payment page.
  on('POST', '/orders/:id/pay', ({ user, params, body }) => ctx.withLock(user.id, () => {
    sandboxOnly();
    expireUnpaid(user.id);
    const o = mine('orders', user, params.id);
    if (o.status !== 'PAYMENT_PENDING') return { order: o };
    if (body.outcome !== 'success') return { order: db.update('orders', o.id, { status: 'PAYMENT_FAILED' }) };
    const nav = ctx.funds.latest(o.schemeCode);
    if (!nav) fail(503, 'Today’s NAV is not available right now. Please try again in a few minutes.');
    ctx.audit(user.id, 'Paid (practice mode)', o.id);
    return { order: allot(db.update('orders', o.id, { payMethod: body.method === 'NETBANKING' ? 'Net banking' : 'UPI', paidAt: ctx.stamp() }), nav) };
  }), client);

  // ── Redemption ──
  const available = (user, code) => {
    const orders = db.all('orders', (o) => o.userId === user.id && o.schemeCode === code);
    return { orders, ...unitsAvailable(txnsOf(orders), { isElss: orders.some(isElss), today: ctx.today() }) };
  };
  on('POST', '/redeem', ({ user, body }) => ctx.withLock(user.id, async () => {
    const seen = repeat(user, body);
    if (seen.order) return { order: seen.order };
    const inv = investorOf(user.id) || fail(400, 'Complete your investor profile first.', { needProfile: true });
    const code = String(body.schemeCode ?? '');
    const { orders, free, locked, total, nextUnlock } = available(user, code);
    need(total > 0, 'You do not hold this fund.');
    need(free > 0, `These ELSS units are locked for 3 years. The first units can be sold from ${nextUnlock}.`);
    const nav = ctx.funds.latest(code) || fail(503, 'Today’s NAV is not available right now. Please try again in a few minutes.');
    need(body.accept === true, 'Please confirm the redemption.');
    let units;
    if (body.all === true) units = free;
    else if (body.units !== undefined) units = floor3(Number(body.units));
    else {
      const amount = wholeRupees(body.amount);
      need(amount !== null && amount >= LIMITS.minRedeem, `Enter at least ${rupees(LIMITS.minRedeem)}, or choose to sell all units.`);
      units = Math.ceil((amount / nav.nav) * 1000 - 1e-6) / 1000;
    }
    need(Number.isFinite(units) && units > 0, 'Enter how much you want to sell.');
    if (units > free + 1e-9) fail(400, `You can sell up to ${free} units (about ${rupees(free * nav.nav)}) today.${locked > 0 ? ` ${locked} units are still locked.` : ''}`);
    const order = db.insert('orders', { ...base(user, { code, name: orders[0].schemeName, cat: orders[0].category }, exchangeName(body.exchange || orders[0].exchange)), type: 'REDEMPTION', requestId: seen.key, units: round3(units), amount: round2(units * nav.nav), nav: nav.nav, navDate: nav.date, status: 'CREATED' });
    try {
      const r = await ctx.exchangeFor(order.exchange).placeRedemption({ investor: inv, order });
      ctx.audit(user.id, 'Sold units', `${order.schemeName} ${order.units} units`);
      return { status: 201, body: { order: db.update('orders', order.id, r) } };
    } catch (e) {
      db.update('orders', order.id, { status: 'FAILED', note: e.message, requestId: '' });
      throw e;
    }
  }), client);

  // ── SIP actions ──
  const nextDate = (s) => {
    if (s.status !== 'ACTIVE') return null;
    if (s.instalments && s.done >= s.instalments) return null;
    let d = s.startDate;
    for (let i = 0; s.lastDue && d <= s.lastDue; ) d = addMonths(s.startDate, ++i);
    return d;
  };
  const sipView = (s) => ({ ...s, nextDate: nextDate(s) });
  const sipAction = (name, from, run) => on('POST', `/sips/:id/${name}`, ({ user, params }) => ctx.withLock(user.id, async () => {
    const s = mine('sips', user, params.id);
    if (!from.includes(s.status)) fail(400, `This SIP is already ${s.status.toLowerCase()}.`);
    const saved = db.update('sips', s.id, await run(s));
    ctx.audit(user.id, `SIP ${name}`, s.schemeName);
    return { sip: sipView(saved) };
  }), client);
  sipAction('cancel', ['ACTIVE', 'PAUSED', 'CREATED'], async (s) => ({ ...(await ctx.exchangeFor(s.exchange).cancelSip({ sip: s })), status: 'CANCELLED', endedOn: ctx.today() }));
  sipAction('pause', ['ACTIVE'], async (s) => ({ ...(await ctx.exchangeFor(s.exchange).pauseSip({ sip: s })), status: 'PAUSED' }));
  // Dates missed while paused are skipped, not collected later.
  sipAction('resume', ['PAUSED'], async (s) => ({ ...(await ctx.exchangeFor(s.exchange).resumeSip({ sip: s })), status: 'ACTIVE', lastDue: ctx.today() >= s.startDate ? ctx.today() : s.lastDue }));

  // Adds the instalments that have fallen due (practice mode; in live mode the exchange
  // does this). Each due date is booked once, however often this runs.
  async function runDueSips(userId) {
    if (ctx.config.exchangeMode !== 'mock') return;
    const today = ctx.today();
    for (const s of db.all('sips', (x) => x.status === 'ACTIVE' && (!userId || x.userId === userId))) {
      let { done, lastDue } = s;
      for (const due of sipDatesDue(s.startDate, s.lastDue, today)) {
        if (s.instalments && done >= s.instalments) break;
        const nav = await ctx.funds.navFor(s.schemeCode, due).catch(() => null);
        if (!nav) break; // that day's NAV is not out yet – try again on the next run
        if (!db.find('orders', (o) => o.sipId === s.id && o.due === due)) bookInstalment(s, due, nav);
        done++;
        lastDue = due;
      }
      const finished = s.instalments && done >= s.instalments;
      if (done !== s.done || finished) db.update('sips', s.id, { done, lastDue, ...(finished ? { status: 'COMPLETED', endedOn: today } : {}) });
    }
  }
  function bookInstalment(s, due, nav) {
    const { userId, exchange, schemeCode, schemeName, category, plan, option, arn, euin, mode, amount } = s;
    const order = db.insert('orders', { userId, exchange, schemeCode, schemeName, category, plan, option, arn, euin, mode, type: 'SIP_INSTALMENT', sipId: s.id, due, amount, ...splitPurchase(amount), status: 'CREATED', payMethod: 'Auto-debit' });
    return allot(order, nav);
  }
  ctx.runDueSips = runDueSips;

  // Practice mode only: lets you see an instalment without waiting a month.
  on('POST', '/sips/:id/try-instalment', ({ user, params }) => ctx.withLock(user.id, () => {
    sandboxOnly();
    const s = mine('sips', user, params.id);
    if (s.status !== 'ACTIVE') fail(400, `This SIP is ${s.status.toLowerCase()}.`);
    const due = nextDate(s) || fail(400, 'This SIP has no more instalments.');
    const nav = ctx.funds.latest(s.schemeCode) || fail(503, 'Today’s NAV is not available right now. Please try again in a few minutes.');
    const order = bookInstalment(s, due, nav);
    const done = s.done + 1;
    db.update('sips', s.id, { done, lastDue: due, ...(s.instalments && done >= s.instalments ? { status: 'COMPLETED', endedOn: ctx.today() } : {}) });
    return { order };
  }), client);

  // ── Portfolio ──
  on('GET', '/portfolio', ({ user }) => ctx.withLock(user.id, async () => {
    expireUnpaid(user.id);
    await runDueSips(user.id);
    const p = portfolioOf(ctx, user.id);
    return {
      today: ctx.today(),
      totals: p.totals,
      holdings: p.holdings.map(slim),
      sales: p.sales,
      orders: db.all('orders', (o) => o.userId === user.id).reverse(),
      sips: db.all('sips', (s) => s.userId === user.id).map(sipView).reverse(),
      investor: investorView(investorOf(user.id)),
    };
  }), client);

  on('GET', '/invest/options', () => ({ limits: LIMITS, choices: PROFILE_CHOICES, exchanges: ctx.exchanges, firstSipDates: Object.fromEntries(Array.from({ length: 28 }, (_, i) => [i + 1, firstSipDate(i + 1, ctx.today(), LIMITS.sipGapDays)])) }));
}
