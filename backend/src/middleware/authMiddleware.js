const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ApiError } = require('../utils/apiResponse');
const { getJwtSecret } = require('../utils/generateToken');

/** Verifies the Bearer token and attaches the fresh user record to req.user. */
async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      throw new ApiError(401, 'Please sign in to continue.');
    }

    const token = header.slice(7).trim();
    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (err) {
      const message =
        err.name === 'TokenExpiredError'
          ? 'Your session has expired. Please sign in again.'
          : 'Invalid session. Please sign in again.';
      throw new ApiError(401, message);
    }

    const user = await User.findById(decoded.id);
    if (!user) throw new ApiError(401, 'Account not found. Please sign in again.');

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { protect };
