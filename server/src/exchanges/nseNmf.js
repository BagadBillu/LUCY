// NSE NMF II adapter (live mode).
//
// NSE shares the NMF II API documentation and UAT access only with registered
// members. Fill each method in from that document. NMF II, like BSE, uses its
// own scheme codes – map AMFI code -> NSE scheme code in resolveSchemeCode().
import { config } from '../config.js';
import { ExchangeNotReady } from './notConfigured.js';

const NAME = 'NSE NMF II';

function assertConfigured(step) {
  const c = config.nse;
  if (!c.memberCode || !c.loginUserId || !c.apiKey || !c.baseUrl) throw new ExchangeNotReady(NAME, step);
}

export const nseNmf = {
  name: 'NSE',
  mode: 'live',
  async resolveSchemeCode(_amfiCode) {
    assertConfigured('Scheme code mapping');
    throw new ExchangeNotReady(NAME, 'Scheme code mapping (load NMF II scheme master)');
  },
  async registerClient(_investor) {
    assertConfigured('Investor (IIN) registration');
    throw new ExchangeNotReady(NAME, 'Investor (IIN) registration');
  },
  async registerMandate(_investor, _opts) {
    assertConfigured('Mandate registration');
    throw new ExchangeNotReady(NAME, 'Mandate registration');
  },
  async placeLumpsum(_args) {
    assertConfigured('Purchase transaction');
    throw new ExchangeNotReady(NAME, 'Purchase transaction');
  },
  async registerSip(_args) {
    assertConfigured('SIP registration');
    throw new ExchangeNotReady(NAME, 'SIP registration');
  },
  async cancelSip(_args) {
    assertConfigured('SIP cancellation');
    throw new ExchangeNotReady(NAME, 'SIP cancellation');
  },
};
