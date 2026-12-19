import api from './api';

// ---------------------------- Expenses ----------------------------

export const listExpenses = (params = {}) => api.get('/expenses', { params });

export const getExpense = (id) => api.get(`/expenses/${id}`);

export const createExpense = (payload) => api.post('/expenses', payload);

export const updateExpense = (id, payload) => api.put(`/expenses/${id}`, payload);

export const deleteExpense = (id) => api.delete(`/expenses/${id}`);

export const clearExpenses = () => api.delete('/expenses');

// ---------------------------- Categories ----------------------------

export const listCategories = () => api.get('/categories');

export const createCategory = (payload) => api.post('/categories', payload);

export const updateCategory = (id, payload) => api.put(`/categories/${id}`, payload);

export const deleteCategory = (id) => api.delete(`/categories/${id}`);

const expenseService = {
  listExpenses,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
  clearExpenses,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};

export default expenseService;
