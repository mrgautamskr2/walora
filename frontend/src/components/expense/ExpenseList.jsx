import EmptyState from '../common/EmptyState';
import { Skeleton } from '../common/Loader';
import ExpenseCard from './ExpenseCard';
import { ReceiptText } from 'lucide-react';

function SkeletonRow() {
  return (
    <div className="expense-item expense-item--skeleton" aria-hidden="true">
      <Skeleton width={42} height={42} radius={13} />
      <div className="expense-item__main">
        <Skeleton width="48%" height={14} />
        <Skeleton width="32%" height={11} />
      </div>
      <div className="expense-item__right">
        <Skeleton width={72} height={16} />
        <Skeleton width={56} height={24} radius={8} />
      </div>
    </div>
  );
}

export default function ExpenseList({
  expenses = [],
  loading = false,
  currency = 'INR',
  onEdit,
  onDelete,
  showDate = true,
  hideMeta = false,
  skeletonCount = 6,
  emptyState = null,
}) {
  if (loading) {
    return (
      <div className="expense-list">
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <SkeletonRow key={index} />
        ))}
      </div>
    );
  }

  if (!expenses.length) {
    return (
      emptyState || (
        <EmptyState
          icon={ReceiptText}
          title="No expenses found"
          description="Once you add expenses they will appear here."
        />
      )
    );
  }

  return (
    <div className="expense-list">
      {expenses.map((expense) => (
        <ExpenseCard
          key={expense.id}
          expense={expense}
          currency={currency}
          onEdit={onEdit}
          onDelete={onDelete}
          showDate={showDate}
          hideMeta={hideMeta}
        />
      ))}
    </div>
  );
}
