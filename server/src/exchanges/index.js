import { config } from '../config.js';
import { createMockExchange } from './mock.js';
import { bse, nse } from './live.js';

export const EXCHANGES = ['BSE', 'NSE'];
const adapters = config.exchangeMode === 'live' ? { BSE: bse, NSE: nse } : { BSE: createMockExchange('BSE'), NSE: createMockExchange('NSE') };
export const exchangeFor = (name) => adapters[name] || adapters[config.defaultExchange];
