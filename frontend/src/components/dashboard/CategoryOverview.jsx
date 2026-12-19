import { Link } from 'react-router-dom';
import { ArrowRight, Tags } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { hexToRgba } from '../../utils/color';
import CategoryIcon from '../common/CategoryIcon';
import EmptyState from '../common/EmptyState';
import { Skeleton } from '../common/Loader';

export default function CategoryOverview({ report, loading = false, currency = 'INR', monthLabel = '' }) {
  const items = report?.items || [];
  const total = report?.total || 0;
  const visible = items.slice(0, 5);
  const remaining = items.length - visible.length;

  return (
    <section className="card category-overview">
      <header className="card__head">
        <div>
          <h2 className="card__title">Category overview</h2>
          <p className="card__sub">Where your money went {monthLabel ? `in ${monthLabel}` : 'this month'}</p>
        </div>
        {monthLabel && <span className="chart-pill">{monthLabel}</span>}
      </header>

      {loading ? (
        <div className="category-overview__list">
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="category-row" key={index}>
              <Skeleton width={40} height={40} radius={12} />
              <div className="category-row__body">
                <Skeleton width="48%" height={13} />
                <Skeleton width="100%" height={8} radius={6} />
              </div>
              <Skeleton width={62} height={14} />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          compact
          icon={Tags}
          title="No spending yet this month"
          description="Record an expense to see your top categories here."
        />
      ) : (
        <>
          <div className="category-overview__list">
            {visible.map((item) => {
              const width = total > 0 ? Math.max(3, Math.min(100, (item.total / total) * 100)) : 0;
              return (
                <div className="category-row" key={item.categoryId ?? 'uncategorized'}>
                  <span
                    className="category-row__icon"
                    style={{ background: hexToRgba(item.color, 0.14), color: item.color }}
                  >
                    <CategoryIcon name={item.icon} size={18} />
                  </span>
                  <div className="category-row__body">
                    <div className="category-row__top">
                      <span className="category-row__name">
                        {item.name}
                        <small>
                          {item.count} expense{item.count === 1 ? '' : 's'}
                        </small>
                      </span>
                      <span className="category-row__amount">
                        {formatCurrency(item.total, currency)}
                        <small>{Math.round(item.percentage)}%</small>
                      </span>
                    </div>
                    <div className="progress">
                      <span
                        className="progress__bar"
                        style={{ width: `${width}%`, background: item.color }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="category-overview__foot">
            <span>
              {remaining > 0
                ? `+ ${remaining} more categor${remaining === 1 ? 'y' : 'ies'}`
                : `${items.length} categories used`}
            </span>
            <Link to="/analytics" className="card__link">
              Full breakdown <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
