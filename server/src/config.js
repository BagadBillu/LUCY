// Settings of the server. Secrets live in server/.env and server/data – never in code.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// Always relative to this file, so the site finds its data wherever it is started from.
const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(SERVER_DIR, '.env'), quiet: true });
const env = process.env;

const dataDir = path.resolve(SERVER_DIR, env.DATA_DIR || 'data');
fs.mkdirSync(dataDir, { recursive: true });

// The key that protects sign-ins. If none is set, a strong one is made once and kept.
function secretKey() {
  const given = (env.JWT_SECRET || '').trim();
  if (given && !/change-?me/i.test(given) && given.length >= 32) return given;
  const file = path.join(dataDir, 'secret.key');
  try {
    const saved = fs.readFileSync(file, 'utf8').trim();
    if (saved.length >= 64) return saved;
  } catch { /* first start */ }
  const fresh = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(file, fresh, { mode: 0o600 });
  return fresh;
}

const port = Number(env.PORT) || 4000;
export const config = {
  serverDir: SERVER_DIR,
  dataDir,
  port,
  production: env.NODE_ENV === 'production',
  // Address of the live website, used in password links, sitemap and search results.
  siteUrl: (env.SITE_URL || `http://localhost:${port}`).trim().replace(/\/+$/, ''),
  secret: secretKey(),
  setupCode: crypto.randomBytes(4).toString('hex').toUpperCase(),
  // How many proxies sit in front of the server (hosting companies usually say 1).
  // Left at 0 a visitor cannot fake an address to get past the limits below.
  trustProxy: Number(env.TRUST_PROXY) || 0,
  exchangeMode: env.EXCHANGE_MODE === 'live' ? 'live' : 'mock',
  defaultExchange: env.DEFAULT_EXCHANGE === 'NSE' ? 'NSE' : 'BSE',
  euin: env.EUIN && !/^E0+$/.test(env.EUIN) ? env.EUIN : '',
  ticker: env.TICKER !== 'off',
  offline: env.OFFLINE === '1', // tests: never call the internet
  smtp: { url: env.SMTP_URL || '', from: env.MAIL_FROM || '' },
  bse: { memberId: env.BSE_MEMBER_ID, userId: env.BSE_USER_ID, password: env.BSE_PASSWORD, passKey: env.BSE_PASSKEY, baseUrl: env.BSE_BASE_URL },
  nse: { memberCode: env.NSE_MEMBER_CODE, loginUserId: env.NSE_LOGIN_USER_ID, apiKey: env.NSE_API_KEY, apiSecret: env.NSE_API_SECRET, baseUrl: env.NSE_BASE_URL },
};
