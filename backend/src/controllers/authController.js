const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Category = require('../models/Category');
const { get, run, isDuplicateError, client } = require('../config/database');
const { ApiError, sendSuccess } = require('../utils/apiResponse');
const { generateToken } = require('../utils/generateToken');
const { DEFAULT_CATEGORIES } = require('../utils/defaultCategories');
const { toDbDateTime } = require('../utils/dateHelpers');
const { round2 } = require('../utils/numbers');

const RESET_TOKEN_TTL_MINUTES = 15;
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

/**
 * UTC timestamp string for DB comparisons.
 * SQLite stores plain 'YYYY-MM-DD HH:MM:SS'; PostgreSQL TIMESTAMPTZ gets an explicit +00 offset.
 */
const dbTimestamp = (date) => `${toDbDateTime(date)}${client === 'postgres' ? '+00' : ''}`;

/** POST /api/auth/register */
async function register(req, res) {
  const name = String(req.body.name).trim();
  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);

  if (await User.emailExists(email)) {
    throw new ApiError(409, 'An account with this email already exists. Try signing in instead.');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (err) {
    if (isDuplicateError(err)) {
      throw new ApiError(409, 'An account with this email already exists. Try signing in instead.');
    }
    throw err;
  }

  await Category.insertDefaults(user.id, DEFAULT_CATEGORIES);

  return sendSuccess(res, {
    status: 201,
    message: 'Account created successfully. Welcome to Walora!',
    data: { token: generateToken(user.id), user },
  });
}

/** POST /api/auth/login */
async function login(req, res) {
  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);

  const row = await User.findByEmail(email);
  if (!row) throw new ApiError(401, 'Invalid email or password.');

  const matches = await bcrypt.compare(password, row.password_hash);
  if (!matches) throw new ApiError(401, 'Invalid email or password.');

  const user = User.toPublic(row);
  const firstName = user.name.split(' ')[0];

  return sendSuccess(res, {
    message: `Welcome back, ${firstName}!`,
    data: { token: generateToken(user.id), user },
  });
}

/** GET /api/auth/me */
async function getMe(req, res) {
  return sendSuccess(res, { data: { user: req.user } });
}

/** PUT /api/auth/profile */
async function updateProfile(req, res) {
  const current = req.user;
  const has = (field) => req.body[field] !== undefined;

  const name = has('name') ? String(req.body.name).trim() : current.name;
  const email = has('email') ? String(req.body.email).trim().toLowerCase() : current.email;
  const currency = has('currency') ? String(req.body.currency).trim().toUpperCase() : current.currency;
  const monthlyBudget = has('monthlyBudget')
    ? round2(Number(req.body.monthlyBudget || 0))
    : current.monthlyBudget;

  if (email !== current.email && (await User.emailExists(email, current.id))) {
    throw new ApiError(409, 'That email address is already in use by another account.');
  }

  const user = await User.update(current.id, { name, email, currency, monthlyBudget });
  return sendSuccess(res, { message: 'Profile updated successfully.', data: { user } });
}

/** PUT /api/auth/password */
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const row = await User.findRowById(req.user.id);

  const matches = row ? await bcrypt.compare(String(currentPassword), row.password_hash) : false;
  if (!matches) {
    throw new ApiError(400, 'Your current password is incorrect.', {
      currentPassword: 'Your current password is incorrect.',
    });
  }

  const passwordHash = await bcrypt.hash(String(newPassword), 10);
  await User.updatePassword(req.user.id, passwordHash);

  return sendSuccess(res, {
    message: 'Password updated successfully.',
    data: { changed: true },
  });
}

/** POST /api/auth/forgot-password */
async function forgotPassword(req, res) {
  const email = String(req.body.email).trim().toLowerCase();
  const row = await User.findByEmail(email);

  if (!row) {
    throw new ApiError(404, 'No account found with this email address.');
  }

  const token = crypto.randomBytes(24).toString('hex');
  const expiresAt = dbTimestamp(new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000));

  await run('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0', [row.id]);
  await run(
    'INSERT INTO password_resets (user_id, token_hash, expires_at, used) VALUES (?, ?, ?, 0)',
    [row.id, sha256(token), expiresAt]
  );

  return sendSuccess(res, {
    message: 'Reset code generated successfully.',
    data: {
      email: row.email,
      resetToken: token,
      expiresInMinutes: RESET_TOKEN_TTL_MINUTES,
      note: 'Email delivery is not configured in this project, so the reset code is returned here directly. It expires in 15 minutes.',
    },
  });
}

/** POST /api/auth/reset-password */
async function resetPassword(req, res) {
  const { token, password } = req.body;

  const row = await get(
    'SELECT id, user_id FROM password_resets WHERE token_hash = ? AND used = 0 ORDER BY id DESC LIMIT 1',
    [sha256(String(token).trim())]
  );

  if (!row) {
    throw new ApiError(400, 'This reset code is invalid or has already been used.');
  }

  const notExpired = await get(
    'SELECT id FROM password_resets WHERE id = ? AND expires_at > ?',
    [row.id, dbTimestamp(new Date())]
  );
  if (!notExpired) {
    throw new ApiError(400, 'This reset code has expired. Please request a new one.');
  }

  const passwordHash = await bcrypt.hash(String(password), 10);
  await User.updatePassword(row.user_id, passwordHash);
  await run('UPDATE password_resets SET used = 1 WHERE user_id = ?', [row.user_id]);

  return sendSuccess(res, {
    message: 'Password reset successfully. You can sign in with your new password now.',
    data: { reset: true },
  });
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
};
