const express = require('express');
const controller = require('../controllers/categoryController');
const { protect } = require('../middleware/authMiddleware');
const { validate, rules } = require('../middleware/validateMiddleware');
const { CATEGORY_COLOR_PATTERN } = require('../utils/constants');

const router = express.Router();

const categoryRules = {
  name: [
    rules.required('Category name is required.'),
    rules.string(),
    rules.maxLength(40, 'Category name must be 40 characters or fewer.'),
  ],
  icon: [rules.pattern(/^[A-Za-z0-9]{1,40}$/, 'Choose a valid icon.')],
  color: [rules.pattern(CATEGORY_COLOR_PATTERN, 'Choose a valid color (for example #0e9f6e).')],
};

router.use(protect);

router.route('/').get(controller.listCategories).post(validate(categoryRules), controller.createCategory);
router
  .route('/:id')
  .put(validate({ ...categoryRules, name: [rules.requiredIfPresent('Category name is required.'), ...categoryRules.name.slice(1)] }), controller.updateCategory)
  .delete(controller.deleteCategory);

module.exports = router;
