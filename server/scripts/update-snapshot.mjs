// Refreshes src/data/funds-snapshot.json, the fund list used until the first live
// download has finished. Run with: npm run snapshot
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFundStore } from '../src/fundStore.js';

const target = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data/funds-snapshot.json');
const dataDir = process.env.SNAPSHOT_CACHE || fs.mkdtempSync(path.join(os.tmpdir(), 'funds-'));
const store = createFundStore({ dataDir });
await store.refresh();
if (store.source() !== 'amfi' || store.returnsAsOf() !== store.asOf()) throw new Error('The download was not complete. Please try again.');
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, JSON.stringify({ asOf: store.asOf(), returnsAsOf: store.returnsAsOf(), funds: store.list() }));
console.log(`Saved ${store.list().length} funds (NAV of ${store.asOf()}) to ${target}`);
