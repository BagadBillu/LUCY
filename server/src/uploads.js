// Pictures added from the admin panel. The file's real contents are checked, a new
// random name is given, and only JPG, PNG and WebP are accepted.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const MAX_BYTES = 4 * 1024 * 1024;
const MAX_FILES = 1000;

export function pictureType(buf) {
  if (buf.length < 16) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}
export function saveUpload(dir, buf) {
  const type = Buffer.isBuffer(buf) && pictureType(buf);
  if (!type) return { status: 400, body: { error: 'Please choose a JPG, PNG or WebP picture.' } };
  fs.mkdirSync(dir, { recursive: true });
  if (fs.readdirSync(dir).length >= MAX_FILES) return { status: 400, body: { error: 'There are too many pictures already. Please delete some first.' } };
  const name = `${crypto.randomBytes(12).toString('hex')}.${type}`;
  fs.writeFileSync(path.join(dir, name), buf);
  return { status: 201, body: { url: `/uploads/${name}` } };
}
