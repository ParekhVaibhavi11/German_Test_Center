import app from './app.js';
import { env } from './config/env.js';
import { checkDbConnection } from './config/db.js';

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
