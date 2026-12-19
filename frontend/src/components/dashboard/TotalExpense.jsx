import { Wallet } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { Skeleton } from '../common/Loader';

export default function TotalExpense({ summary, loading = false, currency = 'INR' }) {
  return (
    <article className="stat-card stat-card--hero">
      <span className="stat-card__orb stat-card__orb--a" aria-hidden="true" />
      <span className="stat-card__orb stat-card__orb--b" aria-hidden="true" />
      <div className="stat-card__top">
        <span className="stat-card__label">Total expense</span>
        <span className="stat-card__icon stat-card__icon--hero">
          <Wallet size={19} aria-hidden="true" />
        </span>
      </div>
      {loading ? (
        <Skeleton width={150} height={34} className="skeleton--on-dark" />
      ) : (
        <p className="stat-card__value">{formatCurrency(summary?.totalExpense || 0, currency)}</p>
      )}
      <div className="stat-card__meta stat-card__meta--hero">
        <span>
          {summary?.totalCount || 0} transaction{summary?.totalCount === 1 ? '' : 's'}
        </span>
        <span className="dot-sep" aria-hidden="true" />
        <span>Avg {formatCurrency(summary?.avgExpense || 0, currency)}</span>
      </div>
    </article>
  );
}
