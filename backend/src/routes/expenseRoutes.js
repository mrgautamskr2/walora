const express = require('express');
const controller = require('../controllers/expenseController');
const { protect } = require('../middleware/authMiddleware');
const { validate, rules } = require('../middleware/validateMiddleware');
const { PAYMENT_METHODS } = require('../utils/constants');
const { isValidISODate } = require('../utils/dateHelpers');

const router = express.Router();

const expenseBodyRules = {
  amount: [
    rules.required('Amount is required.'),
    rules.number('Enter a valid amount.'),
    rules.min(0.01, 'Amount must be greater than 0.'),
    rules.max(1_000_000_000, 'Amount is too large.'),
  ],
  categoryId: [rules.required('Please choose a category.'), rules.number('Choose a valid category.')],
  date: [
    rules.required('Date is required.'),
    rules.custom((value) => (isValidISODate(String(value)) ? null : 'Enter a valid date (YYYY-MM-DD).')),
  ],
  description: [
    rules.string('Description must be text.'),
    rules.maxLength(255, 'Description must be 255 characters or fewer.'),
  ],
  paymentMethod: [rules.oneOf(PAYMENT_METHODS, 'Choose a valid payment method.')],
};

router.use(protect);

router
  .route('/')
  .get(controller.listExpenses)
  .post(validate(expenseBodyRules), controller.createExpense)
  .delete(controller.clearExpenses);

router
  .route('/:id')
  .get(controller.getExpense)
  .put(validate(expenseBodyRules), controller.updateExpense)
  .delete(controller.deleteExpense);

module.exports = router;
