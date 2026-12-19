const fs = require('fs');
const path = require('path');

/**
 * Database layer for Walora.
 *
 * Supports two SQL backends behind one small async interface:
 *   - PostgreSQL on Supabase (production / cloud) via `pg`
 *   - SQLite (zero-config local fallback) via Node's built-in `node:sqlite`
 *
 * All models/services use portable SQL with `?` placeholders. For PostgreSQL
 * the placeholders are converted to `$1, $2, ...` automatically.
 */

function resolveClient() {
  const explicit = String(process.env.DB_CLIENT || '').trim().toLowerCase();
  if (['postgres', 'postgresql', 'supabase'].includes(explicit)) return 'postgres';
  if (explicit === 'sqlite') return 'sqlite';
  if (
    process.env.DATABASE_URL ||
    process.env.SUPABASE_DB_URL ||
    process.env.POSTGRES_URL ||
    process.env.SUPABASE_DB_HOST ||
    process.env.PGHOST
  ) {
    return 'postgres';
  }
  return 'sqlite';
}

const client = resolveClient();
let pgPool = null;
let sqliteDb = null;

/* ------------------------------------------------------------------ */
/* PostgreSQL (Supabase) helpers                                       */
/* ------------------------------------------------------------------ */

function pgConfig() {
  const url = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || process.env.POSTGRES_URL;

  let config;
  let host;

  if (url) {
    host = new URL(url).hostname;
    config = { connectionString: url };
  } else {
    host = process.env.SUPABASE_DB_HOST || process.env.PGHOST || 'localhost';
    config = {
      host,
      port: Number(process.env.SUPABASE_DB_PORT || process.env.PGPORT || 5432),
      user: process.env.SUPABASE_DB_USER || process.env.PGUSER || 'postgres',
      password: process.env.SUPABASE_DB_PASSWORD || process.env.PGPASSWORD || '',
      database: process.env.SUPABASE_DB_NAME || process.env.PGDATABASE || 'postgres',
    };
  }

  const sslEnv = String(process.env.DB_SSL ?? '').trim().toLowerCase();
  const isLocal = ['localhost', '127.0.0.1', '::1'].includes(host);
  const urlWantsSsl = url ? /[?&]sslmode=(require|verify-ca|verify-full|prefer)/i.test(url) : false;
  const useSsl = sslEnv === 'true' || (sslEnv !== 'false' && (!isLocal || urlWantsSsl));

  config.max = Number(process.env.DB_POOL_MAX || 10);
  config.idleTimeoutMillis = 30000;
  config.connectionTimeoutMillis = 15000;
  if (useSsl) config.ssl = { rejectUnauthorized: false };

  return config;
}

function getPool() {
  if (!pgPool) {
    // eslint-disable-next-line global-require
    const { Pool, types } = require('pg');

    // Keep date/numeric handling predictable across PostgreSQL and SQLite:
    //  - DATE / timestamps are returned as strings (no timezone shifting)
    //  - NUMERIC is returned as a JS number
    types.setTypeParser(1082, (value) => value);
    types.setTypeParser(1114, (value) => value);
    types.setTypeParser(1184, (value) => value);
    types.setTypeParser(1700, (value) => Number(value));

    pgPool = new Pool(pgConfig());

    // Prevent an idle client error from crashing the whole process
    pgPool.on('error', (err) => {
      console.error('[db] Unexpected PostgreSQL pool error:', err.message);
    });
  }
  return pgPool;
}

/** Converts `?` placeholders to PostgreSQL `$n` placeholders (and LIKE to ILIKE). */
function toPgSql(sql) {
  let index = 0;
  return sql
    .replace(/\bLIKE\b/gi, 'ILIKE')
    .replace(/\?/g, () => {
      index += 1;
      return `$${index}`;
    });
}

/* ------------------------------------------------------------------ */
/* SQLite helpers                                                      */
/* ------------------------------------------------------------------ */

function getSqlite() {
  if (!sqliteDb) {
    // eslint-disable-next-line global-require
    const { DatabaseSync } = require('node:sqlite');
    const file = process.env.SQLITE_PATH || path.join(__dirname, '../../data/walora.sqlite');
    if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
    sqliteDb = new DatabaseSync(file);
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
    sqliteDb.exec('PRAGMA journal_mode = WAL;');
  }
  return sqliteDb;
}

function normalizeParams(params = []) {
  return params.map((value) => {
    if (value === undefined) return null;
    if (typeof value === 'boolean') return value ? 1 : 0;
    return value;
  });
}

/* ------------------------------------------------------------------ */
/* Public query interface                                              */
/* ------------------------------------------------------------------ */

/** Runs a SELECT and returns all rows. */
async function all(sql, params = []) {
  const values = normalizeParams(params);

  if (client === 'postgres') {
    const result = await getPool().query(toPgSql(sql), values);
    return result.rows;
  }

  return getSqlite().prepare(sql).all(...values);
}

/** Runs a SELECT and returns the first row (or null). */
async function get(sql, params = []) {
  const rows = await all(sql, params);
  return rows[0] || null;
}

/**
 * Runs an INSERT / UPDATE / DELETE.
 * Returns { insertId, affectedRows } on both backends.
 */
async function run(sql, params = []) {
  const values = normalizeParams(params);

  if (client === 'postgres') {
    let text = sql;
    if (/^\s*insert\s+into/i.test(text) && !/\breturning\b/i.test(text)) {
      text = `${text} RETURNING id`;
    }
    const result = await getPool().query(toPgSql(text), values);
    return {
      insertId: Number(result.rows?.[0]?.id ?? 0),
      affectedRows: Number(result.rowCount ?? 0),
    };
  }

  const info = getSqlite().prepare(sql).run(...values);
  return { insertId: Number(info.lastInsertRowid), affectedRows: Number(info.changes) };
}

/* ------------------------------------------------------------------ */
/* Schema                                                              */
/* ------------------------------------------------------------------ */

const POSTGRES_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    currency VARCHAR(8) NOT NULL DEFAULT 'INR',
    monthly_budget NUMERIC(12, 2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name VARCHAR(60) NOT NULL,
    icon VARCHAR(40) NOT NULL DEFAULT 'Wallet',
    color VARCHAR(16) NOT NULL DEFAULT '#0e9f6e',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_categories_user_name UNIQUE (user_id, name)
  )`,

  `CREATE TABLE IF NOT EXISTS expenses (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    category_id INTEGER NULL REFERENCES categories (id) ON DELETE SET NULL,
    amount NUMERIC(12, 2) NOT NULL,
    description VARCHAR(255) NOT NULL DEFAULT '',
    payment_method VARCHAR(30) NOT NULL DEFAULT 'Cash',
    expense_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON expenses (user_id, expense_date)`,
  `CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses (category_id)`,

  `CREATE TABLE IF NOT EXISTS password_resets (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used SMALLINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets (user_id)`,
];

const SQLITE_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    monthly_budget REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT 'Wallet',
    color TEXT NOT NULL DEFAULT '#0e9f6e',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, name),
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )`,

  `CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    category_id INTEGER NULL,
    amount REAL NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    payment_method TEXT NOT NULL DEFAULT 'Cash',
    expense_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL
  )`,

  `CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON expenses (user_id, expense_date)`,

  `CREATE TABLE IF NOT EXISTS password_resets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  )`,
];

async function initDatabase() {
  if (client === 'postgres') {
    const pool = getPool();
    await pool.query('SELECT 1');
    for (const statement of POSTGRES_SCHEMA) {
      await pool.query(statement);
    }
  } else {
    const db = getSqlite();
    for (const statement of SQLITE_SCHEMA) {
      db.exec(statement);
    }
  }
  return client;
}

async function closeDatabase() {
  if (pgPool) {
    await pgPool.end().catch(() => {});
    pgPool = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
}

function isDuplicateError(err) {
  if (!err) return false;
  if (err.code === '23505') return true; // PostgreSQL unique_violation
  return /unique constraint failed/i.test(String(err.message || ''));
}

module.exports = {
  client,
  initDatabase,
  closeDatabase,
  all,
  get,
  run,
  isDuplicateError,
};
