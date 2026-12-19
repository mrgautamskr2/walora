export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const pad = (n) => String(n).padStart(2, '0');

/** Parses 'YYYY-MM-DD' (or any datetime string) into a LOCAL Date without UTC shifting. */
export function parseISODate(value) {
  if (!value) return null;
  const text = String(value).slice(0, 10);
  const parts = text.split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    const [y, m, d] = parts;
    return new Date(y, m - 1, d);
  }
  const fallback = new Date(value);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function toISODate(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getTodayISO() {
  return toISODate(new Date());
}

export function getMonthKey(value = new Date()) {
  if (typeof value === 'string') return value.slice(0, 7);
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}`;
}

/** formatDate('2026-12-19') -> '19 Dec 2026' (medium) */
export function formatDate(value, style = 'medium') {
  const date = parseISODate(value);
  if (!date) return '—';
  const d = date.getDate();
  const m = date.getMonth();
  const y = date.getFullYear();

  switch (style) {
    case 'short':
      return `${d} ${MONTHS_SHORT[m]}`;
    case 'medium':
      return `${d} ${MONTHS_SHORT[m]} ${y}`;
    case 'long':
      return `${d} ${MONTHS[m]} ${y}`;
    case 'full':
      return `${DAYS[date.getDay()]}, ${d} ${MONTHS[m]} ${y}`;
    case 'weekday':
      return DAYS[date.getDay()];
    case 'day':
      return String(d);
    case 'monthShort':
      return `${MONTHS_SHORT[m]} ${y}`;
    case 'iso':
      return toISODate(date);
    default:
      return `${d} ${MONTHS_SHORT[m]} ${y}`;
  }
}

/** formatMonthLabel('2026-12', 'long', true) -> 'December 2026' */
export function formatMonthLabel(monthKey, style = 'long', showYear = true) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return '';
  const [year, month] = monthKey.split('-').map(Number);
  const name = style === 'short' ? MONTHS_SHORT[month - 1] : MONTHS[month - 1];
  return showYear ? `${name} ${year}` : name;
}

/** Today / Yesterday / 19 Dec 2026 */
export function getRelativeLabel(value, todayISO = getTodayISO()) {
  const date = parseISODate(value);
  const today = parseISODate(todayISO);
  if (date && today) {
    const diff = Math.round((today.getTime() - date.getTime()) / 86400000);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    if (diff === -1) return 'Tomorrow';
  }
  return formatDate(value, 'medium');
}

export function getGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
