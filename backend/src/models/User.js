const { get, run } = require('../config/database');

const PUBLIC_COLUMNS = 'id, name, email, currency, monthly_budget, created_at';

/** Converts a DB row into the public user shape returned by the API. */
function toPublic(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    currency: row.currency || 'INR',
    monthlyBudget: Number(row.monthly_budget || 0),
    createdAt: row.created_at,
  };
}

async function findByEmail(email) {
  return get(`SELECT ${PUBLIC_COLUMNS}, password_hash FROM users WHERE email = ?`, [email]);
}

async function findById(id) {
  const row = await get(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`, [id]);
  return toPublic(row);
}

async function findRowById(id) {
  return get(`SELECT ${PUBLIC_COLUMNS}, password_hash FROM users WHERE id = ?`, [id]);
}

async function create({ name, email, passwordHash }) {
  const result = await run(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
    [name, email, passwordHash]
  );
  return findById(result.insertId);
}

async function update(id, { name, email, currency, monthlyBudget }) {
  await run(
    `UPDATE users
     SET name = ?, email = ?, currency = ?, monthly_budget = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [name, email, currency, monthlyBudget, id]
  );
  return findById(id);
}

async function updatePassword(id, passwordHash) {
  await run(
    'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [passwordHash, id]
  );
}

async function emailExists(email, excludeId = null) {
  const row = excludeId
    ? await get('SELECT id FROM users WHERE email = ? AND id <> ?', [email, excludeId])
    : await get('SELECT id FROM users WHERE email = ?', [email]);
  return Boolean(row);
}

module.exports = { toPublic, findByEmail, findById, findRowById, create, update, updatePassword, emailExists };
