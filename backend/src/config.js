import 'dotenv/config';

const need = (k) => {
  if (!process.env[k]) throw new Error(`Missing env var ${k}`);
  return process.env[k];
};

export const config = {
  port: Number(process.env.PORT) || 4000,
  dbUrl: need('DATABASE_URL'),
  jwtSecret: need('JWT_SECRET'),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  isProd: process.env.NODE_ENV === 'production',
};