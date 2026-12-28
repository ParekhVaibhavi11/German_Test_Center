import pg from 'pg';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

const { Pool } = pg;

const poolSettings = {
  max: env.db.poolMax,
  idleTimeoutMillis: env.db.idleTimeoutMillis,
  connectionTimeoutMillis: env.db.connectionTimeoutMillis,
  statement_timeout: env.db.statementTimeout,
  idle_in_transaction_session_timeout: env.db.idleInTransactionSessionTimeout,
};

export const pool = new Pool(
  env.databaseUrl
    ? { connectionString: env.databaseUrl, ...poolSettings }
    : {
        host: env.db.host,
        port: env.db.port,
        database: env.db.database,
        user: env.db.user,
        password: env.db.password,
        ...poolSettings,
      }
);

// pg removes its own error listener while a client is checked out. Attach a listener on
// connect so server-side terminations (e.g. idle-in-transaction timeout) fail only the
// in-flight request instead of crashing the process as an uncaught exception.
pool.on('connect', (client) => {
  client.on('error', (err) => {
    logger.warn('Checked-out PostgreSQL connection closed by server', {
      code: err?.code,
      message: err?.message,
    });
  });
});

pool.on('error', (err) => {
  logger.error('Unexpected idle PostgreSQL pool error', {
    code: err?.code,
    message: err?.message,
  });
});

export async function checkDbConnection() {
  const result = await pool.query('SELECT NOW() AS now');
  return result.rows[0];
}

export async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackErr) {
      logger.warn('PostgreSQL transaction rollback failed', {
        code: rollbackErr?.code,
        message: rollbackErr?.message,
      });
    }
    throw err;
  } finally {
    client.release();
  }
}
