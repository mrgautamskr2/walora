const reportService = require('../services/reportService');
const { sendSuccess } = require('../utils/apiResponse');
const { isValidMonthKey } = require('../utils/dateHelpers');

/** GET /api/reports/summary?today=YYYY-MM-DD */
async function summary(req, res) {
  const data = await reportService.getSummary(req.user.id, {
    today: req.query.today,
    monthlyBudget: req.user.monthlyBudget,
  });
  return sendSuccess(res, { data });
}

/** GET /api/reports/categories?from=&to=&month=YYYY-MM&today=YYYY-MM-DD */
async function categories(req, res) {
  const data = await reportService.getCategoryBreakdown(req.user.id, {
    from: req.query.from,
    to: req.query.to,
    month: req.query.month,
    today: req.query.today,
  });
  return sendSuccess(res, { data });
}

/** GET /api/reports/monthly?months=6&today=YYYY-MM-DD */
async function monthly(req, res) {
  const data = await reportService.getMonthlyTotals(req.user.id, {
    months: req.query.months,
    today: req.query.today,
  });
  return sendSuccess(res, { data });
}

/** GET /api/reports/trend?days=30&today=YYYY-MM-DD */
async function trend(req, res) {
  const data = await reportService.getTrend(req.user.id, {
    days: req.query.days,
    today: req.query.today,
  });
  return sendSuccess(res, { data });
}

/** GET /api/reports/monthly-report?month=YYYY-MM&today=YYYY-MM-DD */
async function monthlyReport(req, res) {
  const month = req.query.month;
  if (month !== undefined && month !== '' && !isValidMonthKey(String(month))) {
    return res.status(400).json({ success: false, message: 'Invalid month. Use the YYYY-MM format.' });
  }
  const data = await reportService.getMonthlyReport(req.user.id, {
    month: month ? String(month) : undefined,
    today: req.query.today,
    monthlyBudget: req.user.monthlyBudget,
  });
  return sendSuccess(res, { data });
}

/** GET /api/reports/analytics?today=YYYY-MM-DD&days=90 */
async function analytics(req, res) {
  const data = await reportService.getAnalytics(req.user.id, {
    today: req.query.today,
    days: req.query.days,
    currency: req.user.currency,
  });
  return sendSuccess(res, { data });
}

module.exports = { summary, categories, monthly, trend, monthlyReport, analytics };
