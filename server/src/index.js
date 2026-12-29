import { config } from './config.js';
import { createServer } from './app.js';
import { missingCredentials } from './exchanges/live.js';

const { app, engine, funds } = createServer();
funds.start();

// Book SIP instalments that have fallen due: at start and then every hour.
const runSips = () => engine.runDueSips().catch((e) => console.error('SIP run failed:', e.message));
setTimeout(runSips, 20000).unref();
setInterval(runSips, 3600000).unref();

const server = app.listen(config.port, () => {
  const setup = !engine.ctx.db.find('users', (u) => u.role === 'admin');
  const lines = ['', `  Alpha Moneyplant server is running on port ${config.port}.`, `  Transactions: ${config.exchangeMode === 'live' ? 'LIVE' : 'PRACTICE MODE (no real money moves)'}`];
  if (config.exchangeMode === 'live' && missingCredentials().length) lines.push(`  Missing exchange passwords in server/.env: ${missingCredentials().join(', ')}`);
  if (setup) lines.push('', '  FIRST TIME ONLY - create your admin account:', `     open  ${config.siteUrl}/setup`, `     code  ${config.setupCode}`);
  console.log(`${lines.join('\n')}\n`);
});
server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `\n  Port ${config.port} is already in use. The website may already be running in another window - close that window first.\n` : e);
  process.exit(1);
});

// One bad request must never take the whole website down.
process.on('unhandledRejection', (e) => console.error('Unexpected problem:', e));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { funds.stop(); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 2000).unref(); });
