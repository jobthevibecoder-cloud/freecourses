import 'dotenv/config';

const need = (k) => {
  if (!process.env[k]) throw new Error(`Missing env var ${k}`);
  return process.env[k];
};

export const config = {
  port: Number(process.env.PORT) || 4000,
  dbUrl: need('DATABASE_URL'),
  authUrl: need('NEON_AUTH_URL').replace(/\/+$/, ''),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  minWatchRatio: Number(process.env.MIN_WATCH_RATIO ?? 0.4),
  dailyXpCap: Number(process.env.DAILY_XP_CAP ?? 600),
};