const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

const pad = (n) => String(n).padStart(2, '0');

function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseISODate(value) {
  const [y, m, d] = String(value).split('-').map(Number);
  return new Date(y, m - 1, d);
}

function isValidISODate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

function isValidMonthKey(value) {
  return typeof value === 'string' && MONTH_KEY.test(value);
}

function getTodayISO() {
  return toISODate(new Date());
}

function addDays(iso, days) {
  const date = parseISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

function getMonthValue(iso) {
  return String(iso).slice(0, 7);
}

function getMonthBounds(month) {
  const [y, m] = month.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  return {
    start: `${month}-01`,
    end: `${month}-${pad(daysInMonth)}`,
    daysInMonth,
  };
}

function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const date = new Date(y, m - 1 + delta, 1);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

/** Monday -> Sunday week containing the given date. */
function getWeekBounds(iso) {
  const date = parseISODate(iso);
  const mondayIndex = (date.getDay() + 6) % 7;
  const start = addDays(iso, -mondayIndex);
  return { start, end: addDays(start, 6) };
}

/** Monday = 0 ... Sunday = 6 */
function getWeekdayIndex(iso) {
  return (parseISODate(iso).getDay() + 6) % 7;
}

/** UTC datetime string accepted by both MySQL DATETIME and SQLite TEXT columns. */
function toDbDateTime(date = new Date()) {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

module.exports = {
  toISODate,
  parseISODate,
  isValidISODate,
  isValidMonthKey,
  getTodayISO,
  addDays,
  getMonthValue,
  getMonthBounds,
  shiftMonth,
  getWeekBounds,
  getWeekdayIndex,
  toDbDateTime,
};
