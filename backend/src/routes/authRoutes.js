const express = require('express');
const controller = require('../controllers/authController');
const { validate, rules } = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { CURRENCIES } = require('../utils/constants');

const router = express.Router();

const registerRules = {
  name: [
    rules.required('Name is required.'),
    rules.string(),
    rules.minLength(2, 'Name must be at least 2 characters.'),
    rules.maxLength(80, 'Name must be at most 80 characters.'),
  ],
  email: [rules.required('Email is required.'), rules.email(), rules.maxLength(160)],
  password: [rules.required('Password is required.'), rules.string(), rules.password()],
};

const loginRules = {
  email: [rules.required('Email is required.'), rules.email()],
  password: [rules.required('Password is required.')],
};

const profileRules = {
  name: [
    rules.requiredIfPresent('Name cannot be empty.'),
    rules.string(),
    rules.minLength(2, 'Name must be at least 2 characters.'),
    rules.maxLength(80, 'Name must be at most 80 characters.'),
  ],
  email: [rules.requiredIfPresent('Email cannot be empty.'), rules.email(), rules.maxLength(160)],
  currency: [rules.oneOf(CURRENCIES, `Currency must be one of: ${CURRENCIES.join(', ')}.`)],
  monthlyBudget: [
    rules.number('Monthly budget must be a number.'),
    rules.min(0, 'Monthly budget cannot be negative.'),
    rules.max(1_000_000_000, 'Monthly budget is too large.'),
  ],
};

const changePasswordRules = {
  currentPassword: [rules.required('Current password is required.')],
  newPassword: [rules.required('New password is required.'), rules.string(), rules.password()],
};

const forgotPasswordRules = {
  email: [rules.required('Email is required.'), rules.email()],
};

const resetPasswordRules = {
  token: [rules.required('Reset code is required.')],
  password: [rules.required('New password is required.'), rules.string(), rules.password()],
};

router.post('/register', validate(registerRules), controller.register);
router.post('/login', validate(loginRules), controller.login);
router.get('/me', protect, controller.getMe);
router.put('/profile', protect, validate(profileRules), controller.updateProfile);
router.put('/password', protect, validate(changePasswordRules), controller.changePassword);
router.post('/forgot-password', validate(forgotPasswordRules), controller.forgotPassword);
router.post('/reset-password', validate(resetPasswordRules), controller.resetPassword);

module.exports = router;
