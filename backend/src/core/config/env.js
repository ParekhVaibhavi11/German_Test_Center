import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().optional().default(''),
  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.coerce.number().int().positive().default(5432),
  DB_NAME: z.string().default('german_cbt'),
  DB_USER: z.string().default('postgres'),
  DB_PASSWORD: z.string().optional().default(''),
  DB_POOL_MAX: z.coerce.number().int().positive().default(20),
  DB_IDLE_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  DB_CONNECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
  DB_STATEMENT_TIMEOUT: z.coerce.number().int().positive().default(15000),
  DB_IDLE_TX_TIMEOUT: z.coerce.number().int().positive().default(30000),
  JWT_SECRET: z.string().optional().default(''),
  JWT_EXPIRES_IN_STAFF: z.string().default('8h'),
  JWT_EXPIRES_IN_STUDENT: z.string().default('24h'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().default('German CBT Center <no-reply@germancbt.local>'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('FATAL: Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;
const isProduction = raw.NODE_ENV === 'production';
const jwtSecret = raw.JWT_SECRET || (isProduction ? '' : 'dev_secret_change_me');

if (isProduction && (!jwtSecret || jwtSecret === 'dev_secret_change_me')) {
  throw new Error('FATAL: JWT_SECRET must be set to a secure value in production.');
}

export const env = {
  nodeEnv: raw.NODE_ENV,
  isProduction,
  port: raw.PORT,
  databaseUrl: raw.DATABASE_URL,
  db: {
    host: raw.DB_HOST,
    port: raw.DB_PORT,
    database: raw.DB_NAME,
    user: raw.DB_USER,
    password: raw.DB_PASSWORD,
    poolMax: raw.DB_POOL_MAX,
    idleTimeoutMillis: raw.DB_IDLE_TIMEOUT_MS,
    connectionTimeoutMillis: raw.DB_CONNECTION_TIMEOUT_MS,
    statementTimeout: raw.DB_STATEMENT_TIMEOUT,
    idleInTransactionSessionTimeout: raw.DB_IDLE_TX_TIMEOUT,
  },
  jwtSecret,
  jwtExpiresInStaff: raw.JWT_EXPIRES_IN_STAFF,
  jwtExpiresInStudent: raw.JWT_EXPIRES_IN_STUDENT,
  corsOrigin: raw.CORS_ORIGIN,
  smtp: {
    host: raw.SMTP_HOST,
    port: raw.SMTP_PORT,
    user: raw.SMTP_USER,
    pass: raw.SMTP_PASS,
    from: raw.SMTP_FROM,
  },
};
