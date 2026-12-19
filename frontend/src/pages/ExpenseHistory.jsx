import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity, ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Download, History, Plus, ReceiptText, Wallet,
} from 'lucide-react';
import expenseService from '../services/expenseService';
import { useAuth } from '../hooks/useAuth';
import { useExpenses } from '../hooks/useExpenses';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import { PageLoader } from '../components/common/Loader';
import ExpenseCard from '../components/expense/ExpenseCard';
import { formatCurrency } from '../utils/formatCurrency';
import {
  MONTHS_SHORT, formatDate, formatMonthLabel, getRelativeLabel, getTodayISO,
} from '../utils/formatDate';
import {
  calculateTotal, getMonthRange, groupExpensesByDate, round2, shiftMonthKey,
} from '../utils/calculateExpenses';
import { exportExpensesToCsv } from '../utils/exportCsv';

export default function ExpenseHistory() {
  const { user } = useAuth();
  const { version, notifyExpenseChange } = useExpenses();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const currency = user?.currency || 'INR';
  const today = getTodayISO();
  const currentMonth = today.slice(0, 7);

  const [month, setMonth] = useState(currentMonth);
  const [showAll, setShowAll] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const range = useMemo(() => getMonthRange(month), [month]);
  const canGoNext = month < currentMonth;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = showAll
        ? { page: 1, limit: 1000, sort: 'date_desc' }
        : { page: 1, limit: 1000, sort: 'date_desc', from: range.from, to: range.to };
      const res = await expenseService.listExpenses(params);
      setItems(res.data.items);
    } catch (err) {
      showToast(err?.message || 'Could not load your expense history.', 'error');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [showAll, range.from, range.to, version, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const groups = useMemo(() => groupExpensesByDate(items), [items]);
  const total = useMemo(() => calculateTotal(items), [items]);
  const todayMonth = formatMonthLabel(month, 'long', true);
  const avgPerDay = showAll
    ? groups.length
      ? round2(total / groups.length)
      : 0
    : round2(total / range.daysInMonth);

  const handleExport = () => {
    if (!items.length) {
      showToast('There are no expenses to export for this view.', 'info');
      return;
    }
    const filename = showAll ? `walora-history-all-${today}.csv` : `walora-history-${month}.csv`;
    exportExpensesToCsv(items, filename);
    showToast(`Exported ${items.length} expense${items.length === 1 ? '' : 's'} to CSV.`, 'success');
  };

  const handleDelete = async () => {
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

  return (
    <div className="page-stack">
      {/* Toolbar */}
      <section className="card card--pad history-toolbar">
        <div className="history-toolbar__left">
          <div className="month-nav">
            <button
              type="button"
              className="icon-btn icon-btn--bordered"
              onClick={() => setMonth((prev) => shiftMonthKey(prev, -1))}
              disabled={showAll}
              aria-label="Previous month"
            >
              <ChevronLeft size={18} />
            </button>
            <label className="month-nav__display">
              <span className="month-nav__label">
                <CalendarDays size={15} aria-hidden="true" /> History month
              </span>
              <input
                type="month"
                className="month-nav__input"
                value={month}
                max={currentMonth}
                disabled={showAll}
                onChange={(event) => {
                  if (event.target.value) setMonth(event.target.value);
                }}
                aria-label="Choose history month"
              />
            </label>
            <button
              type="button"
              className="icon-btn icon-btn--bordered"
              onClick={() => setMonth((prev) => shiftMonthKey(prev, 1))}
              disabled={showAll || !canGoNext}
              aria-label="Next month"
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="filter-periods" role="group" aria-label="History view">
            <button
              type="button"
              className={`chip-btn${!showAll ? ' chip-btn--active' : ''}`}
              onClick={() => setShowAll(false)}
              aria-pressed={!showAll}
            >
              Month view
            </button>
            <button
              type="button"
              className={`chip-btn${showAll ? ' chip-btn--active' : ''}`}
              onClick={() => setShowAll(true)}
              aria-pressed={showAll}
            >
              All time
            </button>
          </div>
        </div>
        <div className="history-toolbar__actions">
          <button type="button" className="btn btn--secondary btn--sm" onClick={handleExport} disabled={loading || !items.length}>
            <Download size={15} aria-hidden="true" /> Export CSV
          </button>
          <Link to="/expenses/new" className="btn btn--primary btn--sm">
            <Plus size={15} aria-hidden="true" /> Add expense
          </Link>
        </div>
      </section>

      {/* Mini stats */}
      <section className="report-stats" aria-label="History summary">
        <article className="card card--pad mini-stat">
          <span className="mini-stat__icon mini-stat__icon--emerald">
            <Wallet size={18} aria-hidden="true" />
          </span>
          <div>
            <p className="mini-stat__label">Total spent</p>
            <p className="mini-stat__value">{formatCurrency(total, currency)}</p>
            <p className="mini-stat__meta">{showAll ? 'All time' : todayMonth}</p>
          </div>
        </article>
        <article className="card card--pad mini-stat">
          <span className="mini-stat__icon mini-stat__icon--sky">
            <ReceiptText size={18} aria-hidden="true" />
          </span>
          <div>
            <p className="mini-stat__label">Transactions</p>
            <p className="mini-stat__value">{items.length}</p>
            <p className="mini-stat__meta">Expense{items.length === 1 ? '' : 's'} recorded</p>
          </div>
        </article>
        <article className="card card--pad mini-stat">
          <span className="mini-stat__icon mini-stat__icon--violet">
            <CalendarDays size={18} aria-hidden="true" />
          </span>
          <div>
            <p className="mini-stat__label">Days with spending</p>
            <p className="mini-stat__value">{groups.length}</p>
            <p className="mini-stat__meta">
              {showAll ? 'Active days all time' : `Out of ${range.daysInMonth} days in ${formatMonthLabel(month, 'long', false)}`}
            </p>
          </div>
        </article>
        <article className="card card--pad mini-stat">
          <span className="mini-stat__icon mini-stat__icon--amber">
            <Activity size={18} aria-hidden="true" />
          </span>
          <div>
            <p className="mini-stat__label">
              {showAll ? 'Average per active day' : 'Average per day'}
            </p>
            <p className="mini-stat__value">{formatCurrency(avgPerDay, currency)}</p>
            <p className="mini-stat__meta">
              {showAll ? 'Across days with expenses' : 'Across every day of the month'}
            </p>
          </div>
        </article>
      </section>

      {/* Timeline */}
      {loading ? (
        <PageLoader label="Loading expense history..." />
      ) : groups.length === 0 ? (
        <div className="card card--pad">
          <EmptyState
            icon={History}
            title={showAll ? 'No expenses recorded yet' : `No expenses in ${todayMonth}`}
            description={
              showAll
                ? 'Once you log expenses, your complete day-by-day timeline will appear here.'
                : 'Try another month from the selector above, or add an expense for this month.'
            }
            action={
              <Link to="/expenses/new" className="btn btn--primary">
                <Plus size={16} aria-hidden="true" /> Add expense
              </Link>
            }
          />
        </div>
      ) : (
        <div className="timeline">
          {groups.map((group) => {
            const dayNumber = Number(group.date.slice(8, 10));
            const monthShort = MONTHS_SHORT[Number(group.date.slice(5, 7)) - 1];
            return (
              <section className="card card--pad timeline-day" key={group.date}>
                <header className="timeline-day__head">
                  <div className="timeline-day__date">
                    <span className="timeline-day__badge" aria-hidden="true">
                      <span className="timeline-day__day">{dayNumber}</span>
                      <span className="timeline-day__month">{monthShort}</span>
                    </span>
                    <div>
                      <h3 className="timeline-day__title">{getRelativeLabel(group.date, today)}</h3>
                      <p className="timeline-day__sub">
                        {formatDate(group.date, 'full')} · {group.count} expense{group.count === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                  <span className="timeline-day__total">{formatCurrency(group.total, currency)}</span>
                </header>
                <div className="expense-list timeline-day__list">
                  {group.items.map((expense) => (
                    <ExpenseCard
                      key={expense.id}
                      expense={expense}
                      currency={currency}
                      showDate={false}
                      onEdit={(item) => navigate(`/expenses/${item.id}/edit`)}
                      onDelete={(item) => setDeleteTarget(item)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        title="Delete this expense?"
        confirmLabel="Delete expense"
        loading={deleting}
        description={
          deleteTarget ? (
            <>
              <p>
                <strong>{deleteTarget.description || deleteTarget.category?.name || 'Expense'}</strong> —{' '}
                {formatCurrency(deleteTarget.amount, currency)} on {formatDate(deleteTarget.date, 'medium')}.
              </p>
              <p className="confirm-dialog__note">This action cannot be undone.</p>
            </>
          ) : null
        }
      />
    </div>
  );
}
