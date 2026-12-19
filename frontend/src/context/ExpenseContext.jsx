import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import expenseService from '../services/expenseService';
import { useAuth } from '../hooks/useAuth';

export const ExpenseContext = createContext(null);

export function ExpenseProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [version, setVersion] = useState(0);

  /** Bumping the version tells every data-driven page to re-fetch. */
  const bumpVersion = useCallback(() => setVersion((v) => v + 1), []);

  const refreshCategories = useCallback(async () => {
    const res = await expenseService.listCategories();
    const next = res.data.categories;
    setCategories(next);
    return next;
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setCategories([]);
      return undefined;
    }
    let cancelled = false;
    setCategoriesLoading(true);
    expenseService
      .listCategories()
      .then((res) => {
        if (!cancelled) setCategories(res.data.categories);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setCategoriesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const addCategory = useCallback(
    async (payload) => {
      const res = await expenseService.createCategory(payload);
      await refreshCategories();
      return res;
    },
    [refreshCategories]
  );

  const editCategory = useCallback(
    async (id, payload) => {
      const res = await expenseService.updateCategory(id, payload);
      await refreshCategories();
      return res;
    },
    [refreshCategories]
  );

  const removeCategory = useCallback(
    async (id) => {
      const res = await expenseService.deleteCategory(id);
      await refreshCategories();
      bumpVersion();
      return res;
    },
    [refreshCategories, bumpVersion]
  );

  /** Call after adding / updating / deleting expenses or clearing data. */
  const notifyExpenseChange = useCallback(() => {
    bumpVersion();
    refreshCategories().catch(() => {});
  }, [bumpVersion, refreshCategories]);

  const value = useMemo(
    () => ({
      categories,
      categoriesLoading,
      refreshCategories,
      addCategory,
      editCategory,
      removeCategory,
      version,
      bumpVersion,
      notifyExpenseChange,
    }),
    [
      categories,
      categoriesLoading,
      refreshCategories,
      addCategory,
      editCategory,
      removeCategory,
      version,
      bumpVersion,
      notifyExpenseChange,
    ]
  );

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}
