import { useId } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { LineChart } from 'lucide-react';
import { formatCompactCurrency, formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { Skeleton } from '../common/Loader';
import EmptyState from '../common/EmptyState';

function TrendTooltip({ active, payload, currency }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__label">{formatDate(item.date, 'full')}</p>
      <p className="chart-tooltip__value">{formatCurrency(item.total, currency)}</p>
      <p className="chart-tooltip__meta">
        {item.count} expense{item.count === 1 ? '' : 's'}
      </p>
    </div>
  );
}

/** Area chart for daily spending. `data` items: { date, total, count } */
export default function SpendingTrend({
  data = [],
  currency = 'INR',
  loading = false,
  title = 'Spending trend',
  subtitle = '',
  headerRight = null,
  height = 250,
  emptyText = 'No expenses recorded in this period yet.',
}) {
  const gradientId = useId().replace(/:/g, '');
  const items = data.map((item) => ({
    ...item,
    total: Number(item.total) || 0,
    label: formatDate(item.date, 'short'),
  }));
  const hasData = items.some((item) => item.total > 0);
  const total = items.reduce((sum, item) => sum + item.total, 0);

  return (
    <section className="card chart-card">
      <header className="card__head">
        <div>
          <h2 className="card__title">{title}</h2>
          {subtitle && <p className="card__sub">{subtitle}</p>}
        </div>
        {headerRight ||
          (hasData ? (
            <span className="chart-pill">
              Total <strong>{formatCurrency(total, currency)}</strong>
            </span>
          ) : null)}
      </header>

      {loading ? (
        <div className="chart-skeleton" style={{ height }}>
          <Skeleton width="100%" height="100%" radius={14} />
        </div>
      ) : !hasData ? (
        <EmptyState compact icon={LineChart} title="No trend to show yet" description={emptyText} />
      ) : (
        <div className="chart-wrap" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={items} margin={{ top: 10, right: 6, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id={`${gradientId}-fill`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--chart-area-top)' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--chart-area-bottom)' }} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="4 6" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                interval="preserveStartEnd"
                minTickGap={32}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={52}
                tickFormatter={(value) => formatCompactCurrency(value, currency)}
              />
              <Tooltip
                content={<TrendTooltip currency={currency} />}
                cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1, strokeDasharray: '4 4' }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="var(--primary)"
                strokeWidth={2.5}
                fill={`url(#${gradientId}-fill)`}
                activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--surface)', fill: 'var(--primary)' }}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
