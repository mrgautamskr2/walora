const jwt = require('jsonwebtoken');

const FALLBACK_SECRET = 'walora-dev-secret-change-this-in-production';

function getJwtSecret() {
  return process.env.JWT_SECRET || FALLBACK_SECRET;
}

/** Signs a JWT for the given user id. */
function generateToken(userId) {
  return jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

module.exports = { generateToken, getJwtSecret, usingFallbackSecret: () => !process.env.JWT_SECRET };
