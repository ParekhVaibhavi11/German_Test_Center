import app from './app.js';
import { env } from './core/config/env.js';
import { checkDbConnection } from './core/config/db.js';

async function start() {
  try {
    const db = await checkDbConnection();
    console.log('PostgreSQL connected at:', db.now);
  } catch (err) {
    console.error('PostgreSQL connection failed:', err.message);
  }

  app.listen(env.port, () => {
    console.log(`Backend server running on http://localhost:${env.port}`);
  });
}

start();
