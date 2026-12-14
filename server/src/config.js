import 'dotenv/config';

const env = process.env;

export const config = {
  port: Number(env.PORT || 4000),
  production: env.NODE_ENV === 'production',
  jwtSecret: env.JWT_SECRET || 'dev-only-secret-change-me',
  adminEmails: (env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
  corsOrigin: (env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
  exchangeMode: env.EXCHANGE_MODE === 'live' ? 'live' : 'mock',
  defaultExchange: env.DEFAULT_EXCHANGE === 'NSE' ? 'NSE' : 'BSE',
  arn: {
    primary: env.ARN_PRIMARY || 'ARN-000000',
    secondary: env.ARN_SECONDARY || '',
    euin: env.EUIN || '',
  },
  bse: {
    memberId: env.BSE_MEMBER_ID,
    userId: env.BSE_USER_ID,
    password: env.BSE_PASSWORD,
    passKey: env.BSE_PASSKEY,
    baseUrl: env.BSE_BASE_URL,
  },
  nse: {
    memberCode: env.NSE_MEMBER_CODE,
    loginUserId: env.NSE_LOGIN_USER_ID,
    apiKey: env.NSE_API_KEY,
    apiSecret: env.NSE_API_SECRET,
    baseUrl: env.NSE_BASE_URL,
  },
  // Government stamp duty on mutual fund purchases (0.005% since 1 July 2020).
  stampDutyRate: 0.00005,
  minLumpsum: 100,
  minSip: 100,
};

if (config.production && config.jwtSecret === 'dev-only-secret-change-me') {
  throw new Error('JWT_SECRET must be set in production');
}
