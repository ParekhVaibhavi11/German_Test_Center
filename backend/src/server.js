import app, { lifecycle } from './app.js';
import { env } from './core/config/env.js';
import { checkDbConnection, pool } from './core/config/db.js';
import { logger } from './core/utils/logger.js';

let server = null;

async function gracefulShutdown(signal) {
  if (lifecycle.isShuttingDown) return;
  lifecycle.isShuttingDown = true;
  logger.info(`Received ${signal}. Starting graceful shutdown...`, { signal });

  const drainPool = async () => {
    try {
      await pool.end();
      logger.info('Database pool drained successfully. Process exiting.');
      process.exit(0);
    } catch (dbErr) {
      logger.error('Error draining database pool during shutdown', {
        message: dbErr?.message,
        code: dbErr?.code,
      });
      process.exit(1);
    }
  };

  if (!server) {
    await drainPool();
    return;
  }

  if (typeof server.closeIdleConnections === 'function') {
    server.closeIdleConnections();
  }

  server.close(async (err) => {
    if (err) {
      logger.error('Error closing HTTP server during shutdown', { message: err?.message });
      process.exit(1);
    }
    await drainPool();
  });

  setTimeout(() => {
    logger.error('Graceful shutdown timed out after 10s. Forcing exit.');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception in process', { message: err?.message, stack: err?.stack });
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason) => {
  const err = reason instanceof Error ? reason : new Error(String(reason));
  logger.error('Unhandled promise rejection in process', { message: err.message, stack: err.stack });
});

async function start() {
  try {
    const db = await checkDbConnection();
    console.log('PostgreSQL connected at:', db.now);
  } catch (err) {
    logger.error('PostgreSQL connection failed on startup; refusing to listen', {
      message: err?.message,
      code: err?.code,
    });
    await pool.end().catch(() => {});
    process.exit(1);
  }

  server = app.listen(env.port, () => {
    console.log(`Backend server running on http://localhost:${env.port}`);
  });
}

start();
