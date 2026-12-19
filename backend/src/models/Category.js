const { all, get, run } = require('../config/database');
const { round2 } = require('../utils/numbers');

const STATS_SELECT = `
  SELECT c.id, c.name, c.icon, c.color, c.created_at,
         COALESCE(SUM(e.amount), 0) AS total_spent,
         COUNT(e.id) AS expense_count
  FROM categories c
  LEFT JOIN expenses e ON e.category_id = c.id AND e.user_id = c.user_id
`;

const STATS_GROUP = 'GROUP BY c.id, c.name, c.icon, c.color, c.created_at';

function map(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    name: row.name,
    icon: row.icon || 'Wallet',
    color: row.color || '#0e9f6e',
    totalSpent: round2(Number(row.total_spent || 0)),
    expenseCount: Number(row.expense_count || 0),
    createdAt: row.created_at || null,
  };
}

/** All categories of a user with all-time spend stats, biggest spend first. */
async function listForUser(userId) {
  const rows = await all(
    `${STATS_SELECT} WHERE c.user_id = ? ${STATS_GROUP} ORDER BY total_spent DESC, c.name ASC`,
    [userId]
  );
  return rows.map(map);
}

async function findByIdForUser(id, userId) {
  const row = await get(
    `${STATS_SELECT} WHERE c.user_id = ? AND c.id = ? ${STATS_GROUP}`,
    [userId, id]
  );
  return map(row);
}

async function existsForUser(id, userId) {
  const row = await get('SELECT id FROM categories WHERE id = ? AND user_id = ?', [id, userId]);
  return Boolean(row);
}

async function findByName(userId, name) {
  return get(
    'SELECT id, name FROM categories WHERE user_id = ? AND LOWER(name) = LOWER(?) LIMIT 1',
    [userId, name]
  );
}

async function create(userId, { name, icon, color }) {
  const result = await run(
    'INSERT INTO categories (user_id, name, icon, color) VALUES (?, ?, ?, ?)',
    [userId, name, icon, color]
  );
  const row = await get('SELECT id, name, icon, color, created_at FROM categories WHERE id = ?', [result.insertId]);
  return map(row);
}

async function update(id, userId, { name, icon, color }) {
  await run(
    'UPDATE categories SET name = ?, icon = ?, color = ? WHERE id = ? AND user_id = ?',
    [name, icon, color, id, userId]
  );
  return findByIdForUser(id, userId);
}

async function remove(id, userId) {
  return run('DELETE FROM categories WHERE id = ? AND user_id = ?', [id, userId]);
}

/** Bulk-inserts starter categories for a freshly registered user. */
async function insertDefaults(userId, defaults) {
  if (!defaults.length) return;
  const placeholders = defaults.map(() => '(?, ?, ?, ?)').join(', ');
  const params = [];
  for (const item of defaults) params.push(userId, item.name, item.icon, item.color);
  await run(
    `INSERT INTO categories (user_id, name, icon, color) VALUES ${placeholders}`,
    params
  );
}

module.exports = {
  listForUser,
  findByIdForUser,
  existsForUser,
  findByName,
  create,
  update,
  remove,
  insertDefaults,
};
