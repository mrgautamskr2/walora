const { all, get, run } = require('../config/database');
const { round2 } = require('../utils/numbers');

const BASE_SELECT = `
  SELECT e.id, e.user_id, e.category_id, e.amount, e.description, e.payment_method,
         e.expense_date, e.created_at, e.updated_at,
         c.name AS category_name, c.icon AS category_icon, c.color AS category_color
  FROM expenses e
  LEFT JOIN categories c ON c.id = e.category_id
`;

const SORT_OPTIONS = {
  date_desc: 'e.expense_date DESC, e.id DESC',
  date_asc: 'e.expense_date ASC, e.id ASC',
  amount_desc: 'e.amount DESC, e.expense_date DESC, e.id DESC',
  amount_asc: 'e.amount ASC, e.expense_date DESC, e.id DESC',
  newest: 'e.created_at DESC, e.id DESC',
};

function map(row) {
  if (!row) return null;
  const hasCategory = row.category_id !== null && row.category_id !== undefined;
  const date = typeof row.expense_date === 'string' ? row.expense_date.slice(0, 10) : row.expense_date;
  return {
    id: Number(row.id),
    amount: round2(Number(row.amount)),
    description: row.description || '',
    paymentMethod: row.payment_method || 'Cash',
    date,
    categoryId: hasCategory ? Number(row.category_id) : null,
    category: hasCategory
      ? {
          id: Number(row.category_id),
          name: row.category_name || 'Uncategorized',
          icon: row.category_icon || 'Wallet',
          color: row.category_color || '#94a3b8',
        }
      : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function buildWhere(userId, filters = {}) {
  const where = ['e.user_id = ?'];
  const params = [userId];

  if (filters.search) {
    where.push('(e.description LIKE ? OR c.name LIKE ? OR e.payment_method LIKE ?)');
    const like = `%${filters.search}%`;
    params.push(like, like, like);
  }
  if (filters.categoryId === 'uncategorized') {
    where.push('e.category_id IS NULL');
  } else if (filters.categoryId) {
    where.push('e.category_id = ?');
    params.push(Number(filters.categoryId));
  }
  if (filters.paymentMethod) {
    where.push('e.payment_method = ?');
    params.push(filters.paymentMethod);
  }
  if (filters.from) {
    where.push('e.expense_date >= ?');
    params.push(filters.from);
  }
  if (filters.to) {
    where.push('e.expense_date <= ?');
    params.push(filters.to);
  }
  return { where: where.join(' AND '), params };
}

/** Paginated, filterable expense list + total count/amount for the same filters. */
async function list(userId, filters, { sort = 'date_desc', limit = 10, offset = 0 } = {}) {
  const { where, params } = buildWhere(userId, filters);
  const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.date_desc;

  const totals = await get(
    `SELECT COUNT(*) AS total_count, COALESCE(SUM(e.amount), 0) AS total_amount
     FROM expenses e
     LEFT JOIN categories c ON c.id = e.category_id
     WHERE ${where}`,
    params
  );

  const rows = await all(
    `${BASE_SELECT} WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map(map),
    total: Number(totals?.total_count || 0),
    totalAmount: round2(Number(totals?.total_amount || 0)),
  };
}

async function findByIdForUser(id, userId) {
  const row = await get(`${BASE_SELECT} WHERE e.id = ? AND e.user_id = ?`, [id, userId]);
  return map(row);
}

async function create(userId, { amount, categoryId, description, paymentMethod, date }) {
  const result = await run(
    `INSERT INTO expenses (user_id, category_id, amount, description, payment_method, expense_date)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, categoryId, amount, description, paymentMethod, date]
  );
  return findByIdForUser(result.insertId, userId);
}

async function update(id, userId, { amount, categoryId, description, paymentMethod, date }) {
  await run(
    `UPDATE expenses
     SET category_id = ?, amount = ?, description = ?, payment_method = ?, expense_date = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND user_id = ?`,
    [categoryId, amount, description, paymentMethod, date, id, userId]
  );
  return findByIdForUser(id, userId);
}

async function remove(id, userId) {
  return run('DELETE FROM expenses WHERE id = ? AND user_id = ?', [id, userId]);
}

async function clearForUser(userId) {
  const result = await run('DELETE FROM expenses WHERE user_id = ?', [userId]);
  return result.affectedRows;
}

/** SUM + COUNT for a user, optionally restricted to an inclusive date range. */
async function totals(userId, from = null, to = null) {
  let sql = 'SELECT COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total FROM expenses WHERE user_id = ?';
  const params = [userId];
  if (from && to) {
    sql += ' AND expense_date BETWEEN ? AND ?';
    params.push(from, to);
  }
  const row = await get(sql, params);
  return { count: Number(row?.count || 0), total: round2(Number(row?.total || 0)) };
}

/** Biggest single expense (all-time). */
async function biggestExpense(userId) {
  const row = await get(
    `SELECT e.id, e.amount, e.description, e.expense_date, e.payment_method,
            c.name AS category_name, c.icon AS category_icon, c.color AS category_color
     FROM expenses e
     LEFT JOIN categories c ON c.id = e.category_id
     WHERE e.user_id = ?
     ORDER BY e.amount DESC, e.expense_date DESC, e.id DESC
     LIMIT 1`,
    [userId]
  );
  if (!row) return null;
  return {
    id: Number(row.id),
    amount: round2(Number(row.amount)),
    description: row.description || '',
    date: typeof row.expense_date === 'string' ? row.expense_date.slice(0, 10) : row.expense_date,
    paymentMethod: row.payment_method,
    category: row.category_name
      ? { name: row.category_name, icon: row.category_icon, color: row.category_color }
      : null,
  };
}

/** Lightweight rows used by report aggregations (computed in JS for SQL portability). */
async function rowsForRange(userId, from = null, to = null) {
  let sql = `
    SELECT e.id, e.amount, e.expense_date, e.payment_method, e.description, e.category_id,
           c.name AS category_name, c.icon AS category_icon, c.color AS category_color
    FROM expenses e
    LEFT JOIN categories c ON c.id = e.category_id
    WHERE e.user_id = ?`;
  const params = [userId];
  if (from && to) {
    sql += ' AND e.expense_date BETWEEN ? AND ?';
    params.push(from, to);
  }
  sql += ' ORDER BY e.expense_date ASC, e.id ASC';
  const rows = await all(sql, params);
  return rows.map((row) => ({
    id: Number(row.id),
    amount: Number(row.amount),
    date: typeof row.expense_date === 'string' ? row.expense_date.slice(0, 10) : row.expense_date,
    paymentMethod: row.payment_method || 'Cash',
    description: row.description || '',
    categoryId: row.category_id === null || row.category_id === undefined ? null : Number(row.category_id),
    categoryName: row.category_name || null,
    categoryIcon: row.category_icon || 'Wallet',
    categoryColor: row.category_color || '#94a3b8',
  }));
}

module.exports = {
  SORT_OPTIONS,
  map,
  list,
  findByIdForUser,
  create,
  update,
  remove,
  clearForUser,
  totals,
  biggestExpense,
  rowsForRange,
};
