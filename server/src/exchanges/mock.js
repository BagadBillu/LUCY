// Sandbox exchange: behaves like BSE StAR MF / NSE NMF II but moves no money.
// Lets you (and your clients, in a demo) walk through the full flow end to end.
import crypto from 'node:crypto';

const ref = (p) => `${p}${Date.now().toString().slice(-8)}${crypto.randomInt(100, 999)}`;

export function createMockExchange(name) {
  return {
    name,
    mode: 'mock',
    async registerClient(investor) {
      return { clientCode: `${name}-${investor.pan}`, status: 'ACTIVE' };
    },
    async registerMandate(investor, { maxAmount }) {
      return {
        mandateId: ref('MD'),
        status: 'APPROVED',
        maxAmount,
        authUrl: null, // live exchanges return an e-mandate / UPI AutoPay link for the client to approve
      };
    },
    async placeLumpsum({ orderId }) {
      return {
        exchangeOrderNo: ref('ORD'),
        status: 'PAYMENT_PENDING',
        paymentUrl: `/pay/${orderId}`,
      };
    },
    async registerSip() {
      return { exchangeSipRegNo: ref('SIP'), status: 'ACTIVE' };
    },
    async cancelSip() {
      return { status: 'CANCELLED' };
    },
  };
}
