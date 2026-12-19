import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { Skeleton } from '../common/Loader';

export default function MonthlyExpense({ summary, loading = false, currency = 'INR' }) {
  const change = summary?.monthChangePercent;
  const hasChange = change !== null && change !== undefined;
  const direction = !hasChange ? 'flat' : change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
  const TrendIcon = direction === 'up' ? TrendingUp : direction === 'down' ? TrendingDown : Minus;

  return (
    <article className="stat-card">
      <div className="stat-card__top">
        <span className="stat-card__label">This month</span>
        <span className="stat-card__icon stat-card__icon--violet">
          <TrendingUp size={19} aria-hidden="true" />
        </span>
      </div>
      {loading ? (
        <Skeleton width={130} height={34} />
      ) : (
        <p className="stat-card__value">{formatCurrency(summary?.monthExpense || 0, currency)}</p>
      )}
      <div className="stat-card__meta">
        {loading ? (
          <Skeleton width={150} height={12} />
        ) : hasChange ? (
          <>
            <span className={`trend-chip trend-chip--${direction}`}>
              <TrendIcon size={13} aria-hidden="true" />
              {change > 0 ? '+' : ''}
              {Math.abs(change)}%
            </span>
            <span>vs last month</span>
          </>
        ) : (
          <span>
            {summary?.lastMonthExpense > 0
              ? `Last month: ${formatCurrency(summary.lastMonthExpense, currency)}`
              : 'No spending recorded last month'}
          </span>
        )}
      </div>
    </article>
  );
}
