// BSE StAR MF adapter (live mode).
//
// BSE issues the API specification, test (UAT) URLs and credentials only to
// registered StAR MF members, so the exact request formats are NOT hard-coded
// here. Each method below names the BSE service it maps to; fill them in from
// the document BSE gives you, test on UAT, then switch BSE_BASE_URL to live.
//
// Important: BSE orders use BSE *scheme codes*, not AMFI codes. Download the
// scheme master from the StAR MF portal and map AMFI code -> BSE scheme code
// in resolveSchemeCode().
import { config } from '../config.js';
import { ExchangeNotReady } from './notConfigured.js';

const NAME = 'BSE StAR MF';

function assertConfigured(step) {
  const c = config.bse;
  if (!c.memberId || !c.userId || !c.password || !c.baseUrl) throw new ExchangeNotReady(NAME, step);
}

export const bseStarMF = {
  name: 'BSE',
  mode: 'live',

  async resolveSchemeCode(_amfiCode) {
    assertConfigured('Scheme code mapping');
    throw new ExchangeNotReady(NAME, 'Scheme code mapping (load BSE scheme master)');
  },

  // UCC / client registration (incl. FATCA + nominee) – BSE "Client Registration" API
  async registerClient(_investor) {
    assertConfigured('Client (UCC) registration');
    throw new ExchangeNotReady(NAME, 'Client (UCC) registration');
  },

  // e-NACH / UPI AutoPay mandate – BSE "Mandate Registration" API; returns an auth link for the client
  async registerMandate(_investor, _opts) {
    assertConfigured('Mandate registration');
    throw new ExchangeNotReady(NAME, 'Mandate registration');
  },

  // Purchase order – BSE "Order Entry" API, then "Payment Gateway" API for the payment link.
  // Client money goes straight to the clearing corporation (ICCL), never to the distributor.
  async placeLumpsum(_args) {
    assertConfigured('Lumpsum order entry');
    throw new ExchangeNotReady(NAME, 'Lumpsum order entry');
  },

  // SIP – BSE "XSIP Registration" API linked to the mandate ID
  async registerSip(_args) {
    assertConfigured('XSIP registration');
    throw new ExchangeNotReady(NAME, 'XSIP registration');
  },

  async cancelSip(_args) {
    assertConfigured('XSIP cancellation');
    throw new ExchangeNotReady(NAME, 'XSIP cancellation');
  },
};
