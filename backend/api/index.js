/**
 * Vercel Serverless Function entry point for the Walora API.
 *
 * Vercel rewrites every request to this handler (see vercel.json), so Express
 * receives the original path (e.g. /api/health, /api/expenses) and routes it
 * exactly like it does when running the standalone server (`src/server.js`).
 *
 * The database schema is initialised lazily once per cold-started instance.
 * On Vercel, environment variables are injected by the platform; locally this
 * file still reads backend/.env if executed outside Vercel.
 */
const path = require('path');

if (!process.env.VERCEL) {
  // eslint-disable-next-line global-require
  require('dotenv').config({ path: path.join(__dirname, '../.env') });
}

const app = require('../src/app');
const { initDatabase } = require('../src/config/database');

let readyPromise = null;

function ensureDatabase() {
  if (!readyPromise) {
    readyPromise = initDatabase().catch((error) => {
      readyPromise = null;
      throw error;
    });
  }
  return readyPromise;
}

module.exports = async (req, res) => {
  try {
    await ensureDatabase();
  } catch (error) {
    console.error('[api] Database initialisation failed:', error.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        message: 'Database is not reachable right now. Please try again shortly.',
      })
    );
    return;
  }

  return app(req, res);
};
