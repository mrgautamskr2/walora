const Expense = require('../models/Expense');
const Category = require('../models/Category');
const { ApiError } = require('../utils/apiResponse');
const { isValidISODate } = require('../utils/dateHelpers');
const { PAYMENT_METHODS } = require('../utils/constants');
const { round2 } = require('../utils/numbers');

const MAX_AMOUNT = 1_000_000_000;
const MAX_LIMIT = 1000;

function normalizePayload(payload = {}) {
  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ApiError(422, 'Amount must be greater than 0.', { amount: 'Enter an amount greater than 0.' });
  }
  if (amount > MAX_AMOUNT) {
    throw new ApiError(422, 'Amount is too large.', { amount: 'Amount is too large.' });
  }

  const categoryId = Number(payload.categoryId);
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    throw new ApiError(422, 'Please choose a category.', { categoryId: 'Please choose a category.' });
  }

  const date = String(payload.date || '').trim();
  if (!isValidISODate(date)) {
    throw new ApiError(422, 'Please enter a valid date (YYYY-MM-DD).', { date: 'Enter a valid date.' });
  }

  const paymentMethod = String(payload.paymentMethod || 'Cash').trim();
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    throw new ApiError(422, 'Please choose a valid payment method.', {
      paymentMethod: 'Choose a valid payment method.',
    });
  }

  const description = String(payload.description ?? '').trim();

  return {
    amount: round2(amount),
    categoryId,
    description,
    paymentMethod,
    date,
  };
}

async function assertCategory(userId, categoryId) {
  const exists = await Category.existsForUser(categoryId, userId);
  if (!exists) {
    throw new ApiError(422, 'Selected category was not found.', {
      categoryId: 'Selected category was not found.',
    });
  }
}

function parseListQuery(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawLimit = parseInt(query.limit, 10) || 10;
  const limit = Math.min(Math.max(rawLimit, 1), MAX_LIMIT);

  const sort = Expense.SORT_OPTIONS[query.sort] ? query.sort : 'date_desc';

  const from = query.from ? String(query.from) : null;
  const to = query.to ? String(query.to) : null;
  if (from && !isValidISODate(from)) throw new ApiError(400, 'Invalid "from" date filter.');
  if (to && !isValidISODate(to)) throw new ApiError(400, 'Invalid "to" date filter.');
  if (from && to && from > to) throw new ApiError(400, '"From" date cannot be after "to" date.');

  let categoryId = null;
  if (query.categoryId === 'uncategorized') {
    categoryId = 'uncategorized';
  } else if (query.categoryId) {
    const parsed = Number(query.categoryId);
    if (Number.isInteger(parsed) && parsed > 0) categoryId = parsed;
  }

  const paymentMethod = PAYMENT_METHODS.includes(query.paymentMethod) ? query.paymentMethod : null;
  const search = String(query.search || '').trim().slice(0, 100);

  return {
    filters: { search, categoryId, paymentMethod, from, to },
    sort,
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

async function listExpenses(userId, query) {
  const { filters, sort, page, limit, offset } = parseListQuery(query);
  const { items, total, totalAmount } = await Expense.list(userId, filters, { sort, limit, offset });

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: offset + items.length < total,
      hasPrev: page > 1,
    },
    summary: { totalAmount, count: total },
  };
}

async function getExpense(userId, id) {
  const expenseId = Number(id);
  if (!Number.isInteger(expenseId) || expenseId <= 0) throw new ApiError(404, 'Expense not found.');
  const expense = await Expense.findByIdForUser(expenseId, userId);
  if (!expense) throw new ApiError(404, 'Expense not found.');
  return expense;
}

async function createExpense(userId, payload) {
  const data = normalizePayload(payload);
  await assertCategory(userId, data.categoryId);
  return Expense.create(userId, data);
}

async function updateExpense(userId, id, payload) {
  const expenseId = Number(id);
  if (!Number.isInteger(expenseId) || expenseId <= 0) throw new ApiError(404, 'Expense not found.');
  const existing = await Expense.findByIdForUser(expenseId, userId);
  if (!existing) throw new ApiError(404, 'Expense not found.');

  const data = normalizePayload(payload);
  await assertCategory(userId, data.categoryId);
  return Expense.update(expenseId, userId, data);
}

async function deleteExpense(userId, id) {
  const expenseId = Number(id);
  if (!Number.isInteger(expenseId) || expenseId <= 0) throw new ApiError(404, 'Expense not found.');
  const result = await Expense.remove(expenseId, userId);
  if (!result.affectedRows) throw new ApiError(404, 'Expense not found.');
  return expenseId;
}

async function clearExpenses(userId) {
  const deleted = await Expense.clearForUser(userId);
  return { deleted };
}

module.exports = {
  MAX_LIMIT,
  listExpenses,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
  clearExpenses,
};
