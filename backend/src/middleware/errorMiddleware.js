const { isDuplicateError } = require('../config/database');

/** 404 handler for unknown API routes. */
function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/** Central error handler - always answers with { success, message, errors? }. */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = Number(err.statusCode || err.status) || 500;
  let message = err.message || 'Something went wrong. Please try again.';
  let errors = err.errors || null;

  // Body parser errors (malformed JSON, payload too large)
  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON in request body.';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large.';
  }

  // Database unique constraints
  if (isDuplicateError(err)) {
    status = 409;
    message = 'A record with these details already exists.';
  }

  // Common PostgreSQL / Supabase connectivity & auth errors -> friendlier message
  if (
    ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'EHOSTUNREACH', 'ECONNRESET', '28P01', '28000', '3D000', '57P03'].includes(
      err.code
    )
  ) {
    status = 503;
    message = 'Database is not reachable. Please check the Supabase / PostgreSQL connection settings.';
  }

  if (status >= 500) {
    console.error('[error]', err);
    if (process.env.NODE_ENV === 'production') {
      message = 'Something went wrong on the server. Please try again.';
      errors = null;
    }
  }

  res.status(status).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
}

module.exports = { notFound, errorHandler };
