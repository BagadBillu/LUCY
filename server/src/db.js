// Keeps the database in server/data/db.json, with a daily backup.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createDb } from '../../shared/memdb.js';
import { istToday } from '../../shared/dates.js';

const KEEP_BACKUPS = 14;

export function openDb(dataDir, now = Date.now) {
  const file = path.join(dataDir, 'db.json');
  const backups = path.join(dataDir, 'backups');

  function load() {
    if (!fs.existsSync(file)) return null;
    const text = fs.readFileSync(file, 'utf8');
    try {
      return JSON.parse(text);
    } catch {
      // Never start empty over a damaged file: that would erase every client on the next
      // save. Stop, and say where the backups are.
      throw new Error(`The data file ${file} is damaged, so the server has stopped to protect it. Copy the newest file from ${backups} over it and start again.`);
    }
  }
  let backedUp = '';
  function backup(text) {
    const day = istToday(now());
    if (backedUp === day) return;
    fs.mkdirSync(backups, { recursive: true });
    const target = path.join(backups, `db-${day}.json`);
    if (!fs.existsSync(target)) fs.writeFileSync(target, text, { mode: 0o600 });
    for (const old of fs.readdirSync(backups).filter((f) => /^db-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().slice(0, -KEEP_BACKUPS)) fs.unlinkSync(path.join(backups, old));
    backedUp = day;
  }
  function save(state) {
    const text = JSON.stringify(state);
    if (fs.existsSync(file) && backedUp !== istToday(now())) backup(fs.readFileSync(file, 'utf8'));
    // Write a full copy first, then swap it in, so a power cut cannot leave half a file.
    const tmp = `${file}.tmp`;
    const fd = fs.openSync(tmp, 'w', 0o600);
    try { fs.writeFileSync(fd, text); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    for (let i = 0; ; i++) {
      try { fs.renameSync(tmp, file); return; } catch (e) {
        // Windows antivirus or backup software can hold the file for a moment.
        if (i >= 20 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e;
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
      }
    }
  }
  return createDb({ load, save, now, randomId: (n) => crypto.randomBytes(n).toString('hex') });
}
