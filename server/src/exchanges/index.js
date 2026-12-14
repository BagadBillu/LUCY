import { config } from '../config.js';
import { createMockExchange } from './mock.js';
import { bseStarMF } from './bseStarMF.js';
import { nseNmf } from './nseNmf.js';

export const EXCHANGES = ['BSE', 'NSE'];

const mocks = { BSE: createMockExchange('BSE'), NSE: createMockExchange('NSE') };
const live = { BSE: bseStarMF, NSE: nseNmf };

export function getExchange(name) {
  const key = EXCHANGES.includes(name) ? name : config.defaultExchange;
  return config.exchangeMode === 'live' ? live[key] : mocks[key];
}
