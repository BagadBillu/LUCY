// Minimal JSON-file data store so the project runs with zero setup.
// For production, replace with a real database (PostgreSQL recommended) –
// the rest of the code only uses the functions exported here.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DIR = path.resolve(process.cwd(), 'data');
const FILE = path.join(DIR, 'db.json');
const EMPTY = { users: [], investors: [], mandates: [], orders: [], sips: [], enquiries: [] };

let state = load();

function load() {
  try {
    return { ...EMPTY, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) };
  } catch {
    return structuredClone(EMPTY);
  }
}

function save() {
  fs.mkdirSync(DIR, { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, FILE);
}

export const newId = (prefix) => `${prefix}_${crypto.randomBytes(8).toString('hex')}`;

export const db = {
  all: (table, filter = () => true) => state[table].filter(filter),
  find: (table, filter) => state[table].find(filter),
  insert(table, row) {
    const record = { id: newId(table.slice(0, 3)), createdAt: new Date().toISOString(), ...row };
    state[table].push(record);
    save();
    return record;
  },
  update(table, id, patch) {
    const row = state[table].find((r) => r.id === id);
    if (!row) return null;
    Object.assign(row, patch, { updatedAt: new Date().toISOString() });
    save();
    return row;
  },
};
