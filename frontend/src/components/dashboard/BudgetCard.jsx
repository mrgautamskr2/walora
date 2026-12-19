import { Link } from 'react-router-dom';
import { CheckCircle2, Target, TriangleAlert } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { Skeleton } from '../common/Loader';

export default function BudgetCard({ summary, loading = false, currency = 'INR' }) {
  const budget = Number(summary?.monthlyBudget || 0);
  const hasBudget = budget > 0;

  if (loading) {
    return (
      <article className="stat-card stat-card--budget">
        <div className="stat-card__top">
          <span className="stat-card__label">Monthly budget</span>
          <span className="stat-card__icon stat-card__icon--amber">
            <Target size={19} aria-hidden="true" />
          </span>
        </div>
        <Skeleton width={130} height={34} />
        <Skeleton width="100%" height={8} radius={6} />
        <Skeleton width={150} height={12} />
      </article>
    );
  }

  if (!hasBudget) {
    return (
      <article className="stat-card stat-card--budget stat-card--no-budget">
        <div className="stat-card__top">
          <span className="stat-card__label">Monthly budget</span>
          <span className="stat-card__icon stat-card__icon--amber">
            <Target size={19} aria-hidden="true" />
          </span>
        </div>
        <p className="stat-card__empty-title">No budget set yet</p>
        <p className="stat-card__empty-text">
          Set a monthly limit and track how much of it you have used.
        </p>
        <Link to="/settings" className="btn btn--soft btn--sm stat-card__cta">
          Set monthly budget
        </Link>
      </article>
    );
  }

  const usedPercent = Number(summary?.budgetUsedPercent || 0);
  const remaining = Number(summary?.budgetRemaining || 0);
  const exceeded = Boolean(summary?.budgetExceeded);
  const width = Math.max(0, Math.min(100, usedPercent));
  const overBy = Math.abs(remaining);

  return (
    <article className={`stat-card stat-card--budget${exceeded ? ' stat-card--over' : ''}`}>
      <div className="stat-card__top">
        <span className="stat-card__label">Monthly budget</span>
        <span className={`stat-card__icon ${exceeded ? 'stat-card__icon--red' : 'stat-card__icon--amber'}`}>
          {exceeded ? <TriangleAlert size={19} aria-hidden="true" /> : <Target size={19} aria-hidden="true" />}
        </span>
      </div>
      <p className="stat-card__value">{formatCurrency(budget, currency)}</p>
      <div
        className={`budget-bar${exceeded ? ' budget-bar--over' : ''}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(usedPercent)}
        aria-label="Monthly budget used"
      >
        <span className="budget-bar__fill" style={{ width: `${width}%` }} />
      </div>
      <div className="stat-card__meta stat-card__meta--budget">
        {exceeded ? (
          <span className="budget-note budget-note--over">
            <TriangleAlert size={13} aria-hidden="true" />
            Over budget by {formatCurrency(overBy, currency)}
          </span>
        ) : (
          <>
            <span className="budget-note">
              <CheckCircle2 size={13} aria-hidden="true" />
              {formatCurrency(remaining, currency)} left
            </span>
            <span className="budget-pct">{Math.round(usedPercent)}% used</span>
          </>
        )}
      </div>
    </article>
  );
}
