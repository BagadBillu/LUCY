// Practice exchange: behaves like BSE StAR MF / NSE NMF II but moves no money.
import crypto from 'node:crypto';

const ref = (p) => `${p}${Date.now().toString().slice(-8)}${crypto.randomInt(100, 1000)}`;

export function createMockExchange(name) {
  return {
    name,
    mode: 'mock',
    registerClient: async (investor) => ({ clientCode: `${name}${investor.pan.slice(-6)}`, status: 'ACTIVE' }),
    // Live exchanges return a link where the client approves the e-mandate / UPI AutoPay.
    registerMandate: async () => ({ mandateId: ref('MD'), status: 'APPROVED' }),
    cancelMandate: async () => ({ status: 'CANCELLED' }),
    placeLumpsum: async () => ({ exchangeOrderNo: ref('ORD'), status: 'PAYMENT_PENDING' }),
    cancelOrder: async () => ({ status: 'CANCELLED' }),
    placeRedemption: async () => ({ exchangeOrderNo: ref('RED'), status: 'PAID' }),
    registerSip: async () => ({ exchangeSipRegNo: ref('SIP'), status: 'ACTIVE' }),
    pauseSip: async () => ({}),
    resumeSip: async () => ({}),
    cancelSip: async () => ({ status: 'CANCELLED' }),
  };
}
