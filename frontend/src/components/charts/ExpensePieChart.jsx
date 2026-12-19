import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartPie } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { Skeleton } from '../common/Loader';
import EmptyState from '../common/EmptyState';

function PieTooltip({ active, payload, currency }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <span className="chart-tooltip__dot" style={{ background: item.color }} />
      <div>
        <p className="chart-tooltip__label">{item.name}</p>
        <p className="chart-tooltip__value">
          {formatCurrency(item.value, currency)} <small>({item.percentage}%)</small>
        </p>
        <p className="chart-tooltip__meta">
          {item.count} expense{item.count === 1 ? '' : 's'}
        </p>
      </div>
    </div>
  );
}

export default function ExpensePieChart({
  data = [],
  total = 0,
  currency = 'INR',
  loading = false,
  title = 'Spending by category',
  subtitle = '',
  emptyText = 'Add expenses to see how your spending splits across categories.',
}) {
  const items = data
    .filter((item) => Number(item.total) > 0)
    .map((item) => ({ ...item, value: Number(item.total) }));
  const hasData = items.length > 0;

  return (
    <section className="card chart-card pie-card">
      <header className="card__head">
        <div>
          <h2 className="card__title">{title}</h2>
          {subtitle && <p className="card__sub">{subtitle}</p>}
        </div>
      </header>

      {loading ? (
        <div className="pie-skeleton">
          <Skeleton width={190} height={190} radius={95} className="skeleton--circle" />
          <div className="pie-skeleton__legend">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} width="100%" height={14} />
            ))}
          </div>
        </div>
      ) : !hasData ? (
        <EmptyState compact icon={ChartPie} title="No category data yet" description={emptyText} />
      ) : (
        <div className="pie-layout">
          <div className="pie-canvas">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={items}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="66%"
                  outerRadius="92%"
                  paddingAngle={items.length > 1 ? 2 : 0}
                  cornerRadius={6}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                >
                  {items.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip content={<PieTooltip currency={currency} />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pie-center">
              <span>Total</span>
              <strong>{formatCurrency(total, currency, { compact: total >= 100000 })}</strong>
            </div>
          </div>

          <ul className="pie-legend">
            {items.slice(0, 6).map((item) => (
              <li key={item.name}>
                <span className="legend-dot" style={{ background: item.color }} />
                <span className="pie-legend__name">{item.name}</span>
                <span className="pie-legend__pct">{Math.round(item.percentage)}%</span>
              </li>
            ))}
            {items.length > 6 && (
              <li className="pie-legend__more">+ {items.length - 6} more categories</li>
            )}
          </ul>
        </div>
      )}
    </section>
  );
}
