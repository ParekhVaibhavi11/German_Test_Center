import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const jwtSecret = process.env.JWT_SECRET || (isProduction ? '' : 'dev_secret_change_me');

if (isProduction && (!jwtSecret || jwtSecret === 'dev_secret_change_me')) {
  throw new Error('FATAL: JWT_SECRET must be set to a secure value in production.');
}

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT || 5000),
  databaseUrl: process.env.DATABASE_URL || '',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME || 'german_cbt',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
  },
  jwtSecret,
  jwtExpiresInStaff: process.env.JWT_EXPIRES_IN_STAFF || '8h',
  jwtExpiresInStudent: process.env.JWT_EXPIRES_IN_STUDENT || '24h',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'German CBT Center <no-reply@germancbt.local>',
  },
};
