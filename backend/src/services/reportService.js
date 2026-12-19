const Expense = require('../models/Expense');
const { ApiError } = require('../utils/apiResponse');
const { round1, round2, percent } = require('../utils/numbers');
const {
  isValidISODate,
  isValidMonthKey,
  getTodayISO,
  addDays,
  getMonthValue,
  getMonthBounds,
  shiftMonth,
  getWeekBounds,
  getWeekdayIndex,
  parseISODate,
} = require('../utils/dateHelpers');

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const pad = (n) => String(n).padStart(2, '0');

function resolveToday(value) {
  return isValidISODate(value) ? value : getTodayISO();
}

function monthName(month, style = 'long') {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', {
    month: style,
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function sumAmount(rows) {
  return round2(rows.reduce((acc, row) => acc + row.amount, 0));
}

function createMoneyFormatter(currency = 'INR') {
  const code = /^[A-Z]{3}$/.test(String(currency)) ? currency : 'INR';
  const locale = code === 'INR' ? 'en-IN' : 'en-US';
  return (value) => {
    const num = Number(value) || 0;
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(num);
  };
}

/* ------------------------------------------------------------------ */
/* Grouping helpers                                                    */
/* ------------------------------------------------------------------ */

function groupByCategory(rows) {
  const map = new Map();
  let total = 0;

  for (const row of rows) {
    total += row.amount;
    const key = row.categoryId === null ? 'none' : row.categoryId;
    if (!map.has(key)) {
      map.set(key, {
        categoryId: row.categoryId,
        name: row.categoryId === null ? 'Uncategorized' : row.categoryName || 'Uncategorized',
        icon: row.categoryId === null ? 'CircleDashed' : row.categoryIcon || 'Wallet',
        color: row.categoryId === null ? '#94a3b8' : row.categoryColor || '#94a3b8',
        total: 0,
        count: 0,
      });
    }
    const entry = map.get(key);
    entry.total += row.amount;
    entry.count += 1;
  }

  const totalRounded = round2(total);
  const items = [...map.values()]
    .sort((a, b) => b.total - a.total)
    .map((item) => ({
      ...item,
      total: round2(item.total),
      percentage: percent(item.total, total),
    }));

  return { total: totalRounded, items };
}

function groupByPaymentMethod(rows) {
  const map = new Map();
  let total = 0;

  for (const row of rows) {
    total += row.amount;
    const method = row.paymentMethod || 'Other';
    if (!map.has(method)) map.set(method, { method, total: 0, count: 0 });
    const entry = map.get(method);
    entry.total += row.amount;
    entry.count += 1;
  }

  const items = [...map.values()]
    .sort((a, b) => b.total - a.total)
    .map((item) => ({
      ...item,
      total: round2(item.total),
      percentage: percent(item.total, total),
    }));

  return { total: round2(total), items };
}

function topExpenses(rows, limit = 5) {
  return [...rows]
    .sort((a, b) => b.amount - a.amount || (a.date < b.date ? 1 : -1) || b.id - a.id)
    .slice(0, limit)
    .map((row) => ({
      id: row.id,
      amount: round2(row.amount),
      description: row.description,
      date: row.date,
      paymentMethod: row.paymentMethod,
      category:
        row.categoryId === null
          ? null
          : {
              id: row.categoryId,
              name: row.categoryName || 'Uncategorized',
              icon: row.categoryIcon || 'Wallet',
              color: row.categoryColor || '#94a3b8',
            },
    }));
}

/* ------------------------------------------------------------------ */
/* Dashboard summary                                                   */
/* ------------------------------------------------------------------ */

async function getSummary(userId, { today: todayParam, monthlyBudget = 0 } = {}) {
  const today = resolveToday(todayParam);
  const month = getMonthValue(today);
  const monthBounds = getMonthBounds(month);
  const prevMonthBounds = getMonthBounds(shiftMonth(month, -1));
  const week = getWeekBounds(today);
  const last7Start = addDays(today, -6);

  const [allTime, todayTotals, weekTotals, monthTotals, prevMonthTotals, last7Totals, biggest] =
    await Promise.all([
      Expense.totals(userId),
      Expense.totals(userId, today, today),
      Expense.totals(userId, week.start, week.end),
      Expense.totals(userId, monthBounds.start, monthBounds.end),
      Expense.totals(userId, prevMonthBounds.start, prevMonthBounds.end),
      Expense.totals(userId, last7Start, today),
      Expense.biggestExpense(userId),
    ]);

  const daysElapsed = parseISODate(today).getDate();
  const budget = round2(Number(monthlyBudget) || 0);
  const hasBudget = budget > 0;
  const monthChangePercent =
    prevMonthTotals.total > 0
      ? round1(((monthTotals.total - prevMonthTotals.total) / prevMonthTotals.total) * 100)
      : null;

  return {
    today,
    month,
    totalExpense: allTime.total,
    totalCount: allTime.count,
    avgExpense: allTime.count ? round2(allTime.total / allTime.count) : 0,
    todayExpense: todayTotals.total,
    todayCount: todayTotals.count,
    weekExpense: weekTotals.total,
    weekCount: weekTotals.count,
    weekStart: week.start,
    weekEnd: week.end,
    monthExpense: monthTotals.total,
    monthCount: monthTotals.count,
    lastMonthExpense: prevMonthTotals.total,
    lastMonthCount: prevMonthTotals.count,
    monthChangePercent,
    daysElapsed,
    avgPerDay: round2(monthTotals.total / Math.max(1, daysElapsed)),
    dailyAvgLast7: round2(last7Totals.total / 7),
    monthlyBudget: budget,
    budgetUsedPercent: hasBudget ? round1((monthTotals.total / budget) * 100) : null,
    budgetRemaining: hasBudget ? round2(budget - monthTotals.total) : null,
    budgetExceeded: hasBudget && monthTotals.total > budget,
    biggestExpense: biggest,
  };
}

/* ------------------------------------------------------------------ */
/* Category breakdown for a range (defaults to current month)          */
/* ------------------------------------------------------------------ */

async function getCategoryBreakdown(userId, { from, to, today: todayParam, month } = {}) {
  const today = resolveToday(todayParam);
  let start = from;
  let end = to;

  if (!(isValidISODate(start) && isValidISODate(end))) {
    const monthKey = isValidMonthKey(month) ? month : getMonthValue(today);
    const bounds = getMonthBounds(monthKey);
    start = bounds.start;
    end = bounds.end;
  }

  const rows = await Expense.rowsForRange(userId, start, end);
  const grouped = groupByCategory(rows);

  return { from: start, to: end, total: grouped.total, items: grouped.items };
}

/* ------------------------------------------------------------------ */
/* Month-wise totals (for bar chart)                                   */
/* ------------------------------------------------------------------ */

async function getMonthlyTotals(userId, { months = 6, today: todayParam } = {}) {
  const today = resolveToday(todayParam);
  const count = Math.min(Math.max(parseInt(months, 10) || 6, 1), 24);
  const currentMonth = getMonthValue(today);

  const keys = [];
  for (let i = count - 1; i >= 0; i -= 1) keys.push(shiftMonth(currentMonth, -i));

  const first = getMonthBounds(keys[0]);
  const last = getMonthBounds(keys[keys.length - 1]);
  const rows = await Expense.rowsForRange(userId, first.start, last.end);

  const bucket = new Map(keys.map((key) => [key, { total: 0, count: 0 }]));
  for (const row of rows) {
    const key = row.date.slice(0, 7);
    if (bucket.has(key)) {
      const entry = bucket.get(key);
      entry.total += row.amount;
      entry.count += 1;
    }
  }

  const items = keys.map((key) => ({
    month: key,
    total: round2(bucket.get(key).total),
    count: bucket.get(key).count,
  }));

  const active = items.filter((item) => item.count > 0);
  return {
    months: items,
    average: active.length ? round2(active.reduce((acc, item) => acc + item.total, 0) / active.length) : 0,
  };
}

/* ------------------------------------------------------------------ */
/* Daily spending trend                                                */
/* ------------------------------------------------------------------ */

async function getTrend(userId, { days = 30, today: todayParam } = {}) {
  const today = resolveToday(todayParam);
  const count = Math.min(Math.max(parseInt(days, 10) || 30, 7), 365);
  const start = addDays(today, -(count - 1));

  const rows = await Expense.rowsForRange(userId, start, today);
  const bucket = new Map();
  for (const row of rows) {
    if (!bucket.has(row.date)) bucket.set(row.date, { total: 0, count: 0 });
    const entry = bucket.get(row.date);
    entry.total += row.amount;
    entry.count += 1;
  }

  const items = [];
  for (let i = 0; i < count; i += 1) {
    const date = addDays(start, i);
    const entry = bucket.get(date);
    items.push({ date, total: round2(entry ? entry.total : 0), count: entry ? entry.count : 0 });
  }

  return { days: count, from: start, to: today, items };
}

/* ------------------------------------------------------------------ */
/* Detailed monthly report                                             */
/* ------------------------------------------------------------------ */

async function getMonthlyReport(userId, { month, today: todayParam, monthlyBudget = 0 } = {}) {
  const today = resolveToday(todayParam);
  const monthKey = month ? String(month) : getMonthValue(today);
  if (!isValidMonthKey(monthKey)) {
    throw new ApiError(400, 'Invalid month. Use the YYYY-MM format.');
  }

  const bounds = getMonthBounds(monthKey);
  const prevMonth = shiftMonth(monthKey, -1);
  const prevBounds = getMonthBounds(prevMonth);

  const [rows, previousTotals] = await Promise.all([
    Expense.rowsForRange(userId, bounds.start, bounds.end),
    Expense.totals(userId, prevBounds.start, prevBounds.end),
  ]);

  const total = sumAmount(rows);
  const count = rows.length;
  const activeDays = new Set(rows.map((row) => row.date));

  const dailyBucket = new Map();
  for (const row of rows) {
    if (!dailyBucket.has(row.date)) dailyBucket.set(row.date, { total: 0, count: 0 });
    const entry = dailyBucket.get(row.date);
    entry.total += row.amount;
    entry.count += 1;
  }

  const daily = [];
  for (let day = 1; day <= bounds.daysInMonth; day += 1) {
    const date = `${monthKey}-${pad(day)}`;
    const entry = dailyBucket.get(date);
    daily.push({
      date,
      day,
      total: round2(entry ? entry.total : 0),
      count: entry ? entry.count : 0,
    });
  }

  const peak = daily.reduce((best, item) => (item.total > (best?.total || 0) ? item : best), null);
  const categories = groupByCategory(rows);
  const paymentMethods = groupByPaymentMethod(rows);
  const top = topExpenses(rows, 5);

  const changeAmount = round2(total - previousTotals.total);
  const changePercent =
    previousTotals.total > 0 ? round1((changeAmount / previousTotals.total) * 100) : null;

  const budget = round2(Number(monthlyBudget) || 0);
  const hasBudget = budget > 0;

  return {
    month: monthKey,
    monthLabel: monthName(monthKey, 'long'),
    from: bounds.start,
    to: bounds.end,
    daysInMonth: bounds.daysInMonth,
    today,
    totals: {
      total,
      count,
      avgPerDay: round2(total / bounds.daysInMonth),
      avgPerExpense: count ? round2(total / count) : 0,
      activeDays: activeDays.size,
      biggestExpense: top[0] || null,
    },
    peakDay: peak,
    previous: {
      month: prevMonth,
      monthLabel: monthName(prevMonth, 'long'),
      total: previousTotals.total,
      count: previousTotals.count,
      changeAmount,
      changePercent,
    },
    daily,
    categories: categories.items,
    paymentMethods: paymentMethods.items,
    topExpenses: top,
    budget: {
      monthlyBudget: budget,
      usedPercent: hasBudget ? round1((total / budget) * 100) : null,
      remaining: hasBudget ? round2(budget - total) : null,
      isOver: hasBudget && total > budget,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Analytics + smart insights                                          */
/* ------------------------------------------------------------------ */

function buildInsights({ rows, categories, paymentMethods, weekday, monthly, top, activeDays, fmt }) {
  if (!rows.length) {
    return [
      {
        id: 'empty',
        type: 'start',
        title: 'No insights yet',
        description: 'Add a few expenses and Walora will start surfacing patterns about where your money goes.',
      },
    ];
  }

  const insights = [];
  const total = sumAmount(rows);

  if (categories[0]) {
    insights.push({
      id: 'top-category',
      type: 'category',
      title: `${categories[0].name} is your biggest category`,
      description: `You have spent ${percent(categories[0].total, total)}% of your money (${fmt(categories[0].total)}) on ${categories[0].name} across ${categories[0].count} expense${categories[0].count === 1 ? '' : 's'}.`,
    });
  }

  if (paymentMethods[0]) {
    insights.push({
      id: 'top-payment',
      type: 'payment',
      title: `${paymentMethods[0].method} is your preferred way to pay`,
      description: `${paymentMethods[0].percentage}% of your spending (${fmt(paymentMethods[0].total)}) goes through ${paymentMethods[0].method}.`,
    });
  }

  const busiestDay = weekday.reduce((best, item) => (item.total > (best?.total || 0) ? item : best), null);
  if (busiestDay && busiestDay.total > 0) {
    insights.push({
      id: 'top-weekday',
      type: 'weekday',
      title: `${busiestDay.label} is your most expensive day`,
      description: `You have spent ${fmt(busiestDay.total)} on ${busiestDay.label}s so far - more than any other day of the week.`,
    });
  }

  if (monthly.length >= 2) {
    const current = monthly[monthly.length - 1];
    const previous = monthly[monthly.length - 2];
    if (previous.total > 0) {
      const change = round1(((current.total - previous.total) / previous.total) * 100);
      insights.push({
        id: 'month-comparison',
        type: 'trend',
        title: change > 0 ? 'Spending is up this month' : change < 0 ? 'Spending is down this month' : 'Spending is steady this month',
        description:
          change > 0
            ? `You have spent ${Math.abs(change)}% more than ${previous.monthLabel}, and the month is not over yet.`
            : change < 0
              ? `You have spent ${Math.abs(change)}% less than ${previous.monthLabel}. Keep it up!`
              : `Your spending is almost identical to ${previous.monthLabel}.`,
      });
    } else if (current.total > 0) {
      insights.push({
        id: 'month-comparison',
        type: 'trend',
        title: 'Fresh month, fresh start',
        description: `You have recorded ${fmt(current.total)} so far this month. No expenses were recorded last month.`,
      });
    }
  }

  if (top[0]) {
    insights.push({
      id: 'biggest-expense',
      type: 'peak',
      title: 'Your biggest single expense',
      description: `${top[0].description || (top[0].category ? top[0].category.name : 'Uncategorized')} on ${top[0].date} - paid via ${top[0].paymentMethod}.`,
    });
  }

  const activeMonths = monthly.filter((item) => item.total > 0);
  const highestMonth = activeMonths.reduce((best, item) => (item.total > best.total ? item : best), { total: 0 });
  insights.push({
    id: 'daily-average',
    type: 'average',
    title: 'Your average spending day',
    description: `You spend about ${fmt(round2(total / Math.max(1, activeDays.size)))} on each day you record an expense.${
      highestMonth.total > 0 ? ` Your costliest month so far is ${highestMonth.monthLabel} (${fmt(highestMonth.total)}).` : ''
    }`,
  });

  return insights;
}

async function getAnalytics(userId, { today: todayParam, days = 90, currency = 'INR' } = {}) {
  const today = resolveToday(todayParam);
  const fmt = createMoneyFormatter(currency);

  const [rows, monthlyResult, trendResult] = await Promise.all([
    Expense.rowsForRange(userId),
    getMonthlyTotals(userId, { months: 12, today }),
    getTrend(userId, { days, today }),
  ]);

  const monthly = monthlyResult.months.map((item) => ({
    ...item,
    monthLabel: monthName(item.month, 'short'),
  }));

  const total = sumAmount(rows);
  const count = rows.length;
  const activeDates = new Set(rows.map((row) => row.date));
  const categories = groupByCategory(rows).items;
  const paymentMethods = groupByPaymentMethod(rows).items;

  const weekdayBuckets = WEEKDAY_LABELS.map((label, index) => ({
    weekday: index,
    label,
    total: 0,
    count: 0,
  }));
  for (const row of rows) {
    const index = getWeekdayIndex(row.date);
    weekdayBuckets[index].total += row.amount;
    weekdayBuckets[index].count += 1;
  }
  const weekday = weekdayBuckets.map((item) => ({
    ...item,
    total: round2(item.total),
    percentage: percent(item.total, total),
  }));

  const top = topExpenses(rows, 5);
  const biggest = top[0] || null;

  const insights = buildInsights({
    rows,
    categories,
    paymentMethods,
    weekday,
    monthly,
    top,
    activeDays: activeDates,
    fmt,
  });

  return {
    generatedFor: today,
    totals: {
      totalExpense: total,
      totalCount: count,
      activeDays: activeDates.size,
      avgPerExpense: count ? round2(total / count) : 0,
      avgPerActiveDay: activeDates.size ? round2(total / activeDates.size) : 0,
      highestDay: (() => {
        const map = new Map();
        for (const row of rows) map.set(row.date, (map.get(row.date) || 0) + row.amount);
        let best = null;
        for (const [date, dayTotal] of map.entries()) {
          if (!best || dayTotal > best.total) best = { date, total: round2(dayTotal) };
        }
        return best;
      })(),
      biggestExpense: biggest,
      averageMonthly: monthlyResult.average,
    },
    monthly,
    trend: trendResult,
    weekday,
    paymentMethods,
    categories,
    topExpenses: top,
    insights,
  };
}

module.exports = {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTotals,
  getTrend,
  getMonthlyReport,
  getAnalytics,
};
