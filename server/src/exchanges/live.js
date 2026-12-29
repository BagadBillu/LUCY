// Live connections to BSE StAR MF and NSE NMF II.
//
// Both exchanges give their API document, test address and passwords only to registered
// members, so the exact request formats are not written here – guessing them could send
// wrong orders with real money. Each step below names the exchange service it needs. When
// your membership is approved, fill the steps in from the exchange's document, test on
// the exchange's test server, and only then set EXCHANGE_MODE=live in server/.env.
//
// Client money goes straight from the client's bank to the exchange's clearing
// corporation, never through the distributor.
import { config } from '../config.js';

export class ExchangeNotReady extends Error {
  constructor(exchange, step) {
    super('Online transactions are not switched on yet. Please call or WhatsApp us and we will help you invest.');
    this.status = 503;
    this.detail = `${exchange}: "${step}" is not connected.`;
  }
}

const STEPS = {
  registerClient: ['Client registration (UCC)', 'Investor registration (IIN)'],
  registerMandate: ['Mandate registration', 'Mandate registration'],
  cancelMandate: ['Mandate cancellation', 'Mandate cancellation'],
  placeLumpsum: ['Order entry + payment link', 'Purchase + payment link'],
  cancelOrder: ['Order cancellation', 'Purchase cancellation'],
  placeRedemption: ['Redemption order', 'Redemption'],
  registerSip: ['XSIP registration', 'SIP registration'],
  pauseSip: ['XSIP pause', 'SIP pause'],
  resumeSip: ['XSIP resume', 'SIP resume'],
  cancelSip: ['XSIP cancellation', 'SIP cancellation'],
};

function liveExchange(name, title, index) {
  const steps = Object.fromEntries(Object.entries(STEPS).map(([fn, names]) => [fn, async () => { throw new ExchangeNotReady(title, names[index]); }]));
  return { name, mode: 'live', ...steps };
}
export const bse = liveExchange('BSE', 'BSE StAR MF', 0);
export const nse = liveExchange('NSE', 'NSE NMF II', 1);

export function missingCredentials() {
  const missing = [];
  if (!config.bse.memberId || !config.bse.userId || !config.bse.password || !config.bse.baseUrl) missing.push('BSE StAR MF');
  if (!config.nse.memberCode || !config.nse.loginUserId || !config.nse.apiKey || !config.nse.baseUrl) missing.push('NSE NMF II');
  return missing;
}
