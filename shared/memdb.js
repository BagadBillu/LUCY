// A tiny in-memory database. The server saves it to a file; the phone demo saves it in
// the browser. For a very large client base, replace this one file with PostgreSQL.
const TABLES = ['users', 'investors', 'mandates', 'orders', 'sips', 'enquiries', 'content', 'settings', 'resets', 'events'];

export function createDb({ load, save, randomId, now = Date.now }) {
  const saved = load() || {};
  const state = Object.fromEntries(TABLES.map((t) => [t, Array.isArray(saved[t]) ? saved[t] : []]));
  const table = (t) => state[t] || (() => { throw new Error(`Unknown table ${t}`); })();
  const write = () => save(state);
  return {
    isEmpty: () => TABLES.every((t) => !state[t].length),
    all: (t, match) => (match ? table(t).filter(match) : [...table(t)]),
    find: (t, match) => table(t).find(match),
    insert(t, row) {
      const record = { id: `${t.slice(0, 3)}_${randomId(8)}`, createdAt: new Date(now()).toISOString(), ...row };
      table(t).push(record);
      write();
      return record;
    },
    update(t, id, patch) {
      const row = table(t).find((r) => r.id === id);
      if (!row) return null;
      Object.assign(row, patch, { updatedAt: new Date(now()).toISOString() });
      write();
      return row;
    },
    removeWhere(t, match) {
      const before = table(t).length;
      state[t] = table(t).filter((r) => !match(r));
      if (state[t].length !== before) write();
      return before - state[t].length;
    },
    removeOldest(t, n) { table(t).splice(0, n); write(); },
  };
}
