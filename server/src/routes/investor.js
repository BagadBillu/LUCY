// Investor onboarding: profile + KYC details -> client registration (UCC / IIN)
// on the chosen exchange(s), and mandate registration for SIPs.
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';
import { getExchange, EXCHANGES } from '../exchanges/index.js';

const router = Router();
router.use(requireAuth);

const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;

const mask = (acct) => (acct ? 'XXXX' + String(acct).slice(-4) : '');

export const investorFor = (userId) => db.find('investors', (i) => i.userId === userId);

function view(inv) {
  if (!inv) return null;
  const { bankAccount, ...rest } = inv;
  return { ...rest, bankAccountMasked: mask(bankAccount) };
}

router.get('/', (req, res) => {
  const inv = investorFor(req.user.id);
  const mandates = db.all('mandates', (m) => m.userId === req.user.id);
  res.json({ investor: view(inv), mandates });
});

router.post('/', async (req, res, next) => {
  try {
    const b = req.body || {};
    const pan = String(b.pan || '').toUpperCase().trim();
    const ifsc = String(b.ifsc || '').toUpperCase().trim();
    const errors = [];
    if (!PAN.test(pan)) errors.push('PAN must look like ABCDE1234F.');
    if (!b.fullName?.trim()) errors.push('Full name (as per PAN) is required.');
    if (!b.dob) errors.push('Date of birth is required.');
    if (!/^\d{9,18}$/.test(String(b.bankAccount || ''))) errors.push('Bank account number should be 9–18 digits.');
    if (!IFSC.test(ifsc)) errors.push('IFSC must look like HDFC0001234.');
    if (!['SAVINGS', 'CURRENT', 'NRE', 'NRO'].includes(b.accountType)) errors.push('Choose an account type.');
    if (!b.address?.trim() || !/^\d{6}$/.test(String(b.pincode || ''))) errors.push('Address and 6-digit PIN code are required.');
    if (!b.nomineeOptOut && !b.nomineeName?.trim()) errors.push('Add a nominee or choose to opt out.');
    if (!b.fatcaIndianTaxResident) errors.push('Please confirm the FATCA declaration.');
    if (!b.kycConfirmed) errors.push('Please confirm your KYC status.');
    if (errors.length) return res.status(400).json({ error: errors.join(' ') });

    const taken = db.find('investors', (i) => i.pan === pan && i.userId !== req.user.id);
    if (taken) return res.status(409).json({ error: 'This PAN is already linked to another account.' });

    const profile = {
      userId: req.user.id,
      pan,
      fullName: b.fullName.trim(),
      dob: b.dob,
      occupation: b.occupation || 'OTHERS',
      taxStatus: b.taxStatus || 'INDIVIDUAL',
      address: b.address.trim(),
      city: (b.city || '').trim(),
      pincode: String(b.pincode),
      bankAccount: String(b.bankAccount),
      ifsc,
      accountType: b.accountType,
      nomineeName: b.nomineeOptOut ? '' : b.nomineeName.trim(),
      nomineeRelation: b.nomineeOptOut ? '' : b.nomineeRelation || '',
      nomineeOptOut: !!b.nomineeOptOut,
      fatcaIndianTaxResident: true,
      kycConfirmed: true,
    };

    // Register the client on every exchange we use so they can transact on either.
    const registrations = {};
    for (const ex of EXCHANGES) registrations[ex] = await getExchange(ex).registerClient(profile);

    const existing = investorFor(req.user.id);
    const saved = existing
      ? db.update('investors', existing.id, { ...profile, registrations })
      : db.insert('investors', { ...profile, registrations });
    res.json({ investor: view(saved) });
  } catch (e) {
    next(e);
  }
});

router.post('/mandate', async (req, res, next) => {
  try {
    const inv = investorFor(req.user.id);
    if (!inv) return res.status(400).json({ error: 'Complete your investor profile first.' });
    const exchange = EXCHANGES.includes(req.body?.exchange) ? req.body.exchange : 'BSE';
    const maxAmount = Number(req.body?.maxAmount);
    if (!Number.isFinite(maxAmount) || maxAmount < 500 || maxAmount > 1000000) {
      return res.status(400).json({ error: 'Mandate limit must be between ₹500 and ₹10,00,000.' });
    }
    const r = await getExchange(exchange).registerMandate(inv, { maxAmount });
    const mandate = db.insert('mandates', { userId: req.user.id, exchange, ...r });
    res.status(201).json({ mandate });
  } catch (e) {
    next(e);
  }
});

export default router;
