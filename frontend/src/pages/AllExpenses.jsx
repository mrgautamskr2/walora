import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, Download, Plus, ReceiptText, RotateCcw, SearchX,
} from 'lucide-react';
import expenseService from '../services/expenseService';
import { useAuth } from '../hooks/useAuth';
import { useExpenses } from '../hooks/useExpenses';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useToast } from '../context/ToastContext';
import ExpenseFilter from '../components/expense/ExpenseFilter';
import ExpenseList from '../components/expense/ExpenseList';
import Button from '../components/common/Button';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import { Skeleton } from '../components/common/Loader';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate, getTodayISO } from '../utils/formatDate';
import { exportExpensesToCsv } from '../utils/exportCsv';

const DEFAULT_FILTERS = {
  search: '',
  categoryId: '',
  paymentMethod: '',
  from: '',
  to: '',
  period: 'all',
};

const PAGE_LIMIT = 10;

function getPageNumbers(current, total) {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) result.push(`gap-${page}`);
    result.push(page);
  });
  return result;
}

export default function AllExpenses() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { categories, version, notifyExpenseChange } = useExpenses();
  const { showToast } = useToast();
  const currency = user?.currency || 'INR';

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sort, setSort] = useState('date_desc');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(filters.search, 350);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const queryParams = useCallback(
    (overrides = {}) => ({
      search: debouncedSearch.trim() || undefined,
      categoryId: filters.categoryId || undefined,
      paymentMethod: filters.paymentMethod || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      ...overrides,
    }),
    [debouncedSearch, filters.categoryId, filters.paymentMethod, filters.from, filters.to]
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await expenseService.listExpenses({ ...queryParams(), page, limit: PAGE_LIMIT, sort });
      const nextPagination = res.data.pagination;
      // If the current page no longer exists (e.g. after deleting the last row), step back.
      if (nextPagination.totalPages > 0 && page > nextPagination.totalPages) {
        setPage(nextPagination.totalPages);
        return;
      }
      if (nextPagination.totalPages === 0 && page > 1) {
        setPage(1);
        return;
      }
      setItems(res.data.items);
      setPagination(nextPagination);
      setSummary(res.data.summary);
    } catch (err) {
      showToast(err?.message || 'Could not load expenses.', 'error');
      setItems([]);
      setPagination(null);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [page, sort, queryParams, version, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFilterChange = (patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      if (patch.from && next.to && patch.from > next.to) next.to = patch.from;
      if (patch.to && next.from && patch.to < next.from) next.from = patch.to;
      return next;
    });
    setPage(1);
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    setSort('date_desc');
    setPage(1);
  };

  const handleSortChange = (nextSort) => {
    setSort(nextSort);
    setPage(1);
  };

  const isFiltered = Boolean(
    filters.search.trim() || filters.categoryId || filters.paymentMethod || filters.from || filters.to
  );

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await expenseService.listExpenses({ ...queryParams(), page: 1, limit: 1000, sort });
      if (!res.data.items.length) {
        showToast('There are no expenses to export for the current filters.', 'info');
        return;
      }
      exportExpensesToCsv(res.data.items, `walora-expenses-${getTodayISO()}.csv`);
      showToast(`Exported ${res.data.items.length} expense${res.data.items.length === 1 ? '' : 's'} to CSV.`, 'success');
    } catch (err) {
      showToast(err?.message || 'Could not export expenses right now.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await expenseService.deleteExpense(deleteTarget.id);
      showToast('Expense deleted successfully.', 'success');
      setDeleteTarget(null);
      notifyExpenseChange();
    } catch (err) {
      showToast(err?.message || 'Could not delete the expense.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const total = pagination?.total || 0;
  const totalPages = pagination?.totalPages || 0;
  const startItem = total === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1;
  const endItem = total === 0 ? 0 : Math.min(page * PAGE_LIMIT, total);
  const pageNumbers = getPageNumbers(page, totalPages);
  const deleteTitle = deleteTarget
    ? deleteTarget.description || deleteTarget.category?.name || 'this expense'
    : '';

  return (
    <div className="page-stack">
      {/* Summary bar */}
      <section className="card card--pad list-head">
        <div className="list-head__stats">
          <div>
            <p className="list-head__label">{isFiltered ? 'Filtered total' : 'Total spent'}</p>
            {loading && !summary ? (
              <Skeleton width={150} height={30} />
            ) : (
              <p className="list-head__value">{formatCurrency(summary?.totalAmount || 0, currency)}</p>
            )}
            <p className="list-head__sub">
              {pagination
                ? `${total} expense${total === 1 ? '' : 's'} found${isFiltered ? ' matching your filters' : ' in total'}`
                : 'Loading expenses...'}
            </p>
          </div>
          <div className="list-head__divider" aria-hidden="true" />
          <div className="list-head__mini">
            <p className="list-head__label">Showing</p>
            <p className="list-head__mini-value">
              {startItem}–{endItem} <small>of {total}</small>
            </p>
          </div>
        </div>
        <div className="list-head__actions">
          <Button variant="secondary" icon={Download} loading={exporting} onClick={handleExport}>
            Export CSV
          </Button>
          <Link to="/expenses/new" className="btn btn--primary">
            <Plus size={17} aria-hidden="true" /> Add expense
          </Link>
        </div>
      </section>

      <ExpenseFilter
        filters={{ ...filters, search: filters.search }}
        onChange={handleFilterChange}
        onReset={handleReset}
        categories={categories}
        sort={sort}
        onSortChange={handleSortChange}
        isFiltered={isFiltered}
      />

      <section className="card card--pad transactions-card">
        <header className="transactions-card__head">
          <div>
            <h2 className="card__title">Transactions</h2>
            <p className="card__sub">
              {isFiltered ? 'Results matching your current filters' : 'Every expense you have recorded'}
            </p>
          </div>
          {isFiltered && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={handleReset}>
              <RotateCcw size={14} aria-hidden="true" /> Clear filters
            </button>
          )}
        </header>

        <ExpenseList
          expenses={items}
          loading={loading}
          currency={currency}
          skeletonCount={6}
          onEdit={(expense) => navigate(`/expenses/${expense.id}/edit`)}
          onDelete={(expense) => setDeleteTarget(expense)}
          emptyState={
            <EmptyState
              icon={isFiltered ? SearchX : ReceiptText}
              title={isFiltered ? 'No expenses match these filters' : 'No expenses yet'}
              description={
                isFiltered
                  ? 'Try a different search term, category or date range, or reset the filters.'
                  : 'Add your first expense and it will show up here right away.'
              }
              action={
                isFiltered ? (
                  <Button variant="secondary" icon={RotateCcw} onClick={handleReset}>
                    Reset filters
                  </Button>
                ) : (
                  <Link to="/expenses/new" className="btn btn--primary">
                    <Plus size={16} aria-hidden="true" /> Add your first expense
                  </Link>
                )
              }
            />
          }
        />

        {!loading && total > 0 && (
          <footer className="pagination">
            <p className="pagination__info">
              Showing <strong>{startItem}</strong>–<strong>{endItem}</strong> of{' '}
              <strong>{total}</strong> expense{total === 1 ? '' : 's'}
            </p>
            <div className="pagination__controls">
              <button
                type="button"
                className="page-btn"
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={!pagination?.hasPrev}
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              {pageNumbers.map((entry) =>
                typeof entry === 'number' ? (
                  <button
                    key={entry}
                    type="button"
                    className={`page-btn${entry === page ? ' page-btn--active' : ''}`}
                    onClick={() => setPage(entry)}
                    aria-current={entry === page ? 'page' : undefined}
                    aria-label={`Page ${entry}`}
                  >
                    {entry}
                  </button>
                ) : (
                  <span key={entry} className="page-gap" aria-hidden="true">
                    …
                  </span>
                )
              )}
              <button
                type="button"
                className="page-btn"
                onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={!pagination?.hasNext}
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </footer>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete this expense?"
        confirmLabel="Delete expense"
        loading={deleting}
        description={
          deleteTarget ? (
            <>
              <p>
                <strong>{deleteTitle}</strong> — {formatCurrency(deleteTarget.amount, currency)} on{' '}
                {formatDate(deleteTarget.date, 'medium')}.
              </p>
              <p className="confirm-dialog__note">This action cannot be undone.</p>
            </>
          ) : null
        }
      />
    </div>
  );
}
