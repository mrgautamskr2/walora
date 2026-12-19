import { Pencil, Trash2 } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { hexToRgba } from '../../utils/color';
import CategoryIcon from '../common/CategoryIcon';

export default function ExpenseCard({
  expense,
  currency = 'INR',
  onEdit,
  onDelete,
  showDate = true,
  hideMeta = false,
}) {
  const category = expense.category;
  const color = category?.color || '#94a3b8';
  const title = expense.description || category?.name || 'Expense';

  return (
    <div className="expense-item">
      <span
        className="expense-item__icon"
        style={{ background: hexToRgba(color, 0.14), color }}
        aria-hidden="true"
      >
        <CategoryIcon name={category?.icon || 'CircleDashed'} size={19} />
      </span>

      <div className="expense-item__main">
        <p className="expense-item__title">{title}</p>
        {!hideMeta && (
          <div className="expense-item__meta">
            <span className="tag" style={{ background: hexToRgba(color, 0.12), color }}>
              <span className="tag__dot" style={{ background: color }} />
              {category?.name || 'Uncategorized'}
            </span>
            {showDate && <span className="meta-text">{formatDate(expense.date, 'medium')}</span>}
            <span className="meta-text meta-text--method">{expense.paymentMethod}</span>
          </div>
        )}
      </div>

      <div className="expense-item__right">
        <p className="expense-item__amount">{formatCurrency(expense.amount, currency)}</p>
        {(onEdit || onDelete) && (
          <div className="expense-item__actions">
            {onEdit && (
              <button
                type="button"
                className="icon-btn icon-btn--sm"
                onClick={() => onEdit(expense)}
                aria-label={`Edit ${title}`}
                title="Edit"
              >
                <Pencil size={15} />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className="icon-btn icon-btn--sm icon-btn--danger"
                onClick={() => onDelete(expense)}
                aria-label={`Delete ${title}`}
                title="Delete"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
