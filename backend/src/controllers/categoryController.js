const Category = require('../models/Category');
const { get, isDuplicateError } = require('../config/database');
const { ApiError, sendSuccess } = require('../utils/apiResponse');
const { CATEGORY_COLOR_PATTERN } = require('../utils/constants');

const ICON_PATTERN = /^[A-Za-z0-9]{1,40}$/;

function sanitizeCategoryInput(body, fallback = {}) {
  const name = body.name !== undefined ? String(body.name).trim() : fallback.name;
  const icon = body.icon !== undefined ? String(body.icon).trim() || 'Wallet' : fallback.icon || 'Wallet';
  const color = body.color !== undefined ? String(body.color).trim() : fallback.color || '#0e9f6e';

  if (!name) throw new ApiError(422, 'Category name is required.', { name: 'Category name is required.' });
  if (name.length > 40) {
    throw new ApiError(422, 'Category name is too long.', { name: 'Use 40 characters or fewer.' });
  }
  if (!ICON_PATTERN.test(icon)) {
    throw new ApiError(422, 'Invalid category icon.', { icon: 'Choose a valid icon.' });
  }
  if (!CATEGORY_COLOR_PATTERN.test(color)) {
    throw new ApiError(422, 'Invalid category color.', { color: 'Choose a valid color.' });
  }
  return { name, icon, color };
}

/** GET /api/categories */
async function listCategories(req, res) {
  const categories = await Category.listForUser(req.user.id);
  return sendSuccess(res, { data: { categories } });
}

/** POST /api/categories */
async function createCategory(req, res) {
  const userId = req.user.id;
  const data = sanitizeCategoryInput(req.body);

  if (await Category.findByName(userId, data.name)) {
    throw new ApiError(409, `A category named "${data.name}" already exists.`, {
      name: 'You already have a category with this name.',
    });
  }

  try {
    const category = await Category.create(userId, data);
    return sendSuccess(res, { status: 201, message: 'Category created successfully.', data: { category } });
  } catch (err) {
    if (isDuplicateError(err)) {
      throw new ApiError(409, `A category named "${data.name}" already exists.`, {
        name: 'You already have a category with this name.',
      });
    }
    throw err;
  }
}

/** PUT /api/categories/:id */
async function updateCategory(req, res) {
  const userId = req.user.id;
  const categoryId = Number(req.params.id);
  if (!Number.isInteger(categoryId) || categoryId <= 0) throw new ApiError(404, 'Category not found.');

  const existing = await Category.findByIdForUser(categoryId, userId);
  if (!existing) throw new ApiError(404, 'Category not found.');

  const data = sanitizeCategoryInput(req.body, existing);

  const duplicate = await Category.findByName(userId, data.name);
  if (duplicate && Number(duplicate.id) !== categoryId) {
    throw new ApiError(409, `A category named "${data.name}" already exists.`, {
      name: 'You already have a category with this name.',
    });
  }

  const category = await Category.update(categoryId, userId, data);
  return sendSuccess(res, { message: 'Category updated successfully.', data: { category } });
}

/** DELETE /api/categories/:id */
async function deleteCategory(req, res) {
  const userId = req.user.id;
  const categoryId = Number(req.params.id);
  if (!Number.isInteger(categoryId) || categoryId <= 0) throw new ApiError(404, 'Category not found.');

  const existing = await Category.findByIdForUser(categoryId, userId);
  if (!existing) throw new ApiError(404, 'Category not found.');

  const usage = await get(
    'SELECT COUNT(*) AS count FROM expenses WHERE user_id = ? AND category_id = ?',
    [userId, categoryId]
  );
  const movedExpenses = Number(usage?.count || 0);

  await Category.remove(categoryId, userId);

  const message =
    movedExpenses > 0
      ? `Category deleted. ${movedExpenses} expense${movedExpenses === 1 ? '' : 's'} moved to Uncategorized.`
      : 'Category deleted successfully.';

  return sendSuccess(res, { message, data: { id: categoryId, movedExpenses } });
}

module.exports = { listCategories, createCategory, updateCategory, deleteCategory };
