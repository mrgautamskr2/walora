import { Link } from 'react-router-dom';
import { ArrowRight, Plus, ReceiptText } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate, getRelativeLabel } from '../../utils/formatDate';
import CategoryIcon from '../common/CategoryIcon';
import EmptyState from '../common/EmptyState';
import { Skeleton } from '../common/Loader';
import { hexToRgba } from '../../utils/color';

export default function RecentExpenses({ expenses = [], loading = false, currency = 'INR' }) {
  return (
    <section className="card recent-card">
      <header className="card__head">
        <div>
          <h2 className="card__title">Recent expenses</h2>
          <p className="card__sub">Your latest transactions</p>
        </div>
        <Link to="/expenses" className="card__link">
          View all <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </header>

      {loading ? (
        <div className="recent-list">
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="recent-item recent-item--skeleton" key={index}>
              <Skeleton width={42} height={42} radius={13} />
              <div className="recent-item__main">
                <Skeleton width="55%" height={14} />
                <Skeleton width="38%" height={11} />
              </div>
              <Skeleton width={68} height={16} />
            </div>
          ))}
        </div>
      ) : expenses.length === 0 ? (
        <EmptyState
          compact
          icon={ReceiptText}
          title="Nothing here yet"
          description="Add your first expense and it will show up right here."
          action={
            <Link to="/expenses/new" className="btn btn--primary btn--sm">
              <Plus size={15} aria-hidden="true" /> Add expense
            </Link>
          }
        />
      ) : (
        <ul className="recent-list">
          {expenses.map((expense) => {
            const category = expense.category;
            const color = category?.color || '#94a3b8';
            return (
              <li key={expense.id}>
                <Link
                  to={`/expenses/${expense.id}/edit`}
                  className="recent-item"
                  title="Edit expense"
                >
                  <span
                    className="recent-item__icon"
                    style={{ background: hexToRgba(color, 0.14), color }}
                  >
                    <CategoryIcon name={category?.icon || 'CircleDashed'} size={19} />
                  </span>
                  <span className="recent-item__main">
                    <span className="recent-item__title">
                      {expense.description || category?.name || 'Expense'}
                    </span>
                    <span className="recent-item__meta">
                      {category?.name || 'Uncategorized'} · {getRelativeLabel(expense.date)} ·{' '}
                      {expense.paymentMethod}
                    </span>
                  </span>
                  <span className="recent-item__right">
                    <span className="recent-item__amount">
                      {formatCurrency(expense.amount, currency)}
                    </span>
                    <span className="recent-item__date">{formatDate(expense.date, 'short')}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
