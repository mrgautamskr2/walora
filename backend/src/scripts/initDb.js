const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const { initDatabase, closeDatabase, client } = require('../config/database');

(async () => {
  try {
    await initDatabase();
    console.log(`Database ready (${client === 'postgres' ? 'PostgreSQL / Supabase' : 'SQLite'}).`);
    console.log('Tables ensured: users, categories, expenses, password_resets.');
  } catch (err) {
    console.error('Database initialization failed:', err.message);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
})();
