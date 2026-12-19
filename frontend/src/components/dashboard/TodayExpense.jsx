import { CalendarDays } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { Skeleton } from '../common/Loader';

export default function TodayExpense({ summary, loading = false, currency = 'INR' }) {
  const count = summary?.todayCount || 0;
  return (
    <article className="stat-card">
      <div className="stat-card__top">
        <span className="stat-card__label">Today&apos;s expense</span>
        <span className="stat-card__icon stat-card__icon--sky">
          <CalendarDays size={19} aria-hidden="true" />
        </span>
      </div>
      {loading ? (
        <Skeleton width={120} height={34} />
      ) : (
        <p className="stat-card__value">{formatCurrency(summary?.todayExpense || 0, currency)}</p>
      )}
      <div className="stat-card__meta">
        <span>
          {count} transaction{count === 1 ? '' : 's'} today
        </span>
      </div>
    </article>
  );
}
