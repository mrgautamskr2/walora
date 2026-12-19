import api from './api';

const clean = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''));

export const getSummary = (today) => api.get('/reports/summary', { params: clean({ today }) });

export const getCategoryReport = (params = {}) => api.get('/reports/categories', { params: clean(params) });

export const getMonthlyTotals = (months = 6, today) =>
  api.get('/reports/monthly', { params: clean({ months, today }) });

export const getTrend = (days = 30, today) => api.get('/reports/trend', { params: clean({ days, today }) });

export const getMonthlyReport = (month, today) =>
  api.get('/reports/monthly-report', { params: clean({ month, today }) });

export const getAnalytics = (today, days = 90) => api.get('/reports/analytics', { params: clean({ today, days }) });

const reportService = {
  getSummary,
  getCategoryReport,
  getMonthlyTotals,
  getTrend,
  getMonthlyReport,
  getAnalytics,
};

export default reportService;
