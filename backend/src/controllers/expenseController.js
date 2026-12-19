const expenseService = require('../services/expenseService');
const { sendSuccess } = require('../utils/apiResponse');

/** GET /api/expenses */
async function listExpenses(req, res) {
  const data = await expenseService.listExpenses(req.user.id, req.query);
  return sendSuccess(res, { data });
}

/** GET /api/expenses/:id */
async function getExpense(req, res) {
  const expense = await expenseService.getExpense(req.user.id, req.params.id);
  return sendSuccess(res, { data: { expense } });
}

/** POST /api/expenses */
async function createExpense(req, res) {
  const expense = await expenseService.createExpense(req.user.id, req.body);
  return sendSuccess(res, {
    status: 201,
    message: 'Expense added successfully.',
    data: { expense },
  });
}

/** PUT /api/expenses/:id */
async function updateExpense(req, res) {
  const expense = await expenseService.updateExpense(req.user.id, req.params.id, req.body);
  return sendSuccess(res, { message: 'Expense updated successfully.', data: { expense } });
}

/** DELETE /api/expenses/:id */
async function deleteExpense(req, res) {
  const id = await expenseService.deleteExpense(req.user.id, req.params.id);
  return sendSuccess(res, { message: 'Expense deleted successfully.', data: { id } });
}

/** DELETE /api/expenses */
async function clearExpenses(req, res) {
  const data = await expenseService.clearExpenses(req.user.id);
  return sendSuccess(res, {
    message:
      data.deleted > 0
        ? `All ${data.deleted} expense${data.deleted === 1 ? '' : 's'} deleted successfully.`
        : 'You have no expenses to delete.',
    data,
  });
}

module.exports = { listExpenses, getExpense, createExpense, updateExpense, deleteExpense, clearExpenses };
