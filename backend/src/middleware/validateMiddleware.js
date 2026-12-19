const { ApiError } = require('../utils/apiResponse');

const isEmpty = (value) =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

/**
 * Tiny rule builders. Each rule returns an error message (string) or null.
 * Rules skip empty values unless they are "required" style rules, so they can
 * be combined freely on optional fields.
 */
const rules = {
  required: (message = 'This field is required.') => (value) => (isEmpty(value) ? message : null),

  /** Fails when the field is present in the body but blank. */
  requiredIfPresent: (message = 'This field cannot be empty.') => (value) =>
    value !== undefined && isEmpty(value) ? message : null,

  string: (message = 'Must be valid text.') => (value) =>
    value !== undefined && value !== null && typeof value !== 'string' ? message : null,

  minLength: (min, message) => (value) =>
    !isEmpty(value) && String(value).trim().length < min
      ? message || `Must be at least ${min} characters.`
      : null,

  maxLength: (max, message) => (value) =>
    !isEmpty(value) && String(value).trim().length > max
      ? message || `Must be at most ${max} characters.`
      : null,

  email: (message = 'Enter a valid email address.') => (value) =>
    !isEmpty(value) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim()) ? message : null,

  password: (message = 'Password must be at least 8 characters and include a letter and a number.') =>
    (value) => {
      if (isEmpty(value)) return null;
      const text = String(value);
      return text.length < 8 || !/[A-Za-z]/.test(text) || !/\d/.test(text) ? message : null;
    },

  number: (message = 'Must be a valid number.') => (value) =>
    value === undefined || value === null || value === ''
      ? null
      : Number.isNaN(Number(value))
        ? message
        : null,

  min: (min, message) => (value) =>
    value !== undefined && value !== null && value !== '' && Number(value) < min
      ? message || `Must be at least ${min}.`
      : null,

  max: (max, message) => (value) =>
    value !== undefined && value !== null && value !== '' && Number(value) > max
      ? message || `Must be at most ${max}.`
      : null,

  oneOf: (allowed, message) => (value) =>
    !isEmpty(value) && !allowed.includes(value)
      ? message || `Must be one of: ${allowed.join(', ')}.`
      : null,

  pattern: (regex, message) => (value) =>
    !isEmpty(value) && !regex.test(String(value)) ? message : null,

  custom: (fn) => fn,
};

/**
 * Validates req.body against a { field: [rules...] } map.
 * On failure forwards a 422 ApiError with per-field messages.
 */
function validate(fieldRules) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = {};

    for (const [field, checks] of Object.entries(fieldRules)) {
      for (const check of checks) {
        const message = check(body[field], body);
        if (message) {
          errors[field] = message;
          break;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      return next(new ApiError(422, 'Please fix the highlighted fields.', errors));
    }
    return next();
  };
}

module.exports = { validate, rules };
