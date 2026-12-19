import { getTodayISO, parseISODate, toISODate } from './formatDate';

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function calculateTotal(expenses = []) {
  return round2(expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0));
}

export function addDaysISO(iso, days) {
  const date = parseISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

/** Returns { from, to, daysInMonth } for a 'YYYY-MM' key. */
export function getMonthRange(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  return {
    from: `${monthKey}-01`,
    to: `${monthKey}-${String(daysInMonth).padStart(2, '0')}`,
    daysInMonth,
  };
}

export function shiftMonthKey(monthKey, delta) {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** Quick filter ranges used by the expense filter chips. */
export function getPeriodRange(period, todayISO = getTodayISO()) {
  switch (period) {
    case 'today':
      return { from: todayISO, to: todayISO };
    case 'week': {
      const date = parseISODate(todayISO);
      const mondayOffset = (date.getDay() + 6) % 7;
      const start = addDaysISO(todayISO, -mondayOffset);
      return { from: start, to: addDaysISO(start, 6) };
    }
    case 'month': {
      const range = getMonthRange(todayISO.slice(0, 7));
      return { from: range.from, to: range.to };
    }
    case 'lastMonth': {
      const range = getMonthRange(shiftMonthKey(todayISO.slice(0, 7), -1));
      return { from: range.from, to: range.to };
    }
    case 'last7':
      return { from: addDaysISO(todayISO, -6), to: todayISO };
    case 'last30':
      return { from: addDaysISO(todayISO, -29), to: todayISO };
    default:
      return { from: '', to: '' };
  }
}

/** Groups expenses by date (newest first) with per-day totals. */
export function groupExpensesByDate(expenses = []) {
  const map = new Map();
  for (const expense of expenses) {
    if (!map.has(expense.date)) {
      map.set(expense.date, { date: expense.date, items: [], total: 0, count: 0 });
    }
    const group = map.get(expense.date);
    group.items.push(expense);
    group.total = round2(group.total + (Number(expense.amount) || 0));
    group.count += 1;
  }
  return [...map.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function percentOf(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 1000) / 10;
}
