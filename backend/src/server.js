const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const app = require('./app');
const { initDatabase, closeDatabase, client } = require('./config/database');
const { usingFallbackSecret } = require('./utils/generateToken');

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    await initDatabase();

    if (usingFallbackSecret() && process.env.NODE_ENV === 'production') {
      console.warn('[warn] JWT_SECRET is not set - using the development fallback secret. Set JWT_SECRET in backend/.env.');
    }

    const server = app.listen(PORT, () => {
      console.log('');
      console.log('  Walora API is running');
      console.log(`  -> Local:    http://localhost:${PORT}`);
      console.log(`  -> Database: ${client === 'postgres' ? 'PostgreSQL (Supabase)' : 'SQLite (local file)'}`);
      console.log(`  -> Health:   http://localhost:${PORT}/api/health`);
      console.log('');
    });

    const shutdown = (signal) => {
      console.log(`\n[server] ${signal} received, shutting down...`);
      server.close(async () => {
        await closeDatabase();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 5000).unref();
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[server] Failed to start:', err.message);
    if (client === 'postgres') {
      console.error(
        'Check the Supabase / PostgreSQL settings in backend/.env (DATABASE_URL with the Supabase connection string, or SUPABASE_DB_HOST / SUPABASE_DB_USER / SUPABASE_DB_PASSWORD / SUPABASE_DB_NAME).'
      );
    }
    process.exit(1);
  }
}

start();
