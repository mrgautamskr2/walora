/** Error type that carries an HTTP status code and optional field errors. */
class ApiError extends Error {
  constructor(statusCode, message, errors = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
  }
}

/** Consistent success envelope: { success, message, data } */
function sendSuccess(res, { status = 200, message = 'Success', data = null } = {}) {
  return res.status(status).json({ success: true, message, data });
}

module.exports = { ApiError, sendSuccess };
