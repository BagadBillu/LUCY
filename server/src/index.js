import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import authRoutes from './routes/auth.js';
import fundRoutes from './routes/funds.js';
import investorRoutes from './routes/investor.js';
import orderRoutes from './routes/orders.js';
import enquiryRoutes from './routes/enquiries.js';
import adminRoutes from './routes/admin.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/meta', (_req, res) =>
  res.json({
    mode: config.exchangeMode,
    defaultExchange: config.defaultExchange,
    exchanges: ['BSE', 'NSE'],
    arn: config.arn,
    stampDutyRate: config.stampDutyRate,
    minLumpsum: config.minLumpsum,
    minSip: config.minSip,
  })
);
app.use('/api/auth', authRoutes);
app.use('/api/funds', fundRoutes);
app.use('/api/investor', investorRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// In production, serve the built React app from the same server.
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 && !err.status ? 'Something went wrong. Please try again.' : err.message });
});

app.listen(config.port, () => {
  console.log(`Alpha Moneyplant API on http://localhost:${config.port}  (exchange mode: ${config.exchangeMode})`);
});
