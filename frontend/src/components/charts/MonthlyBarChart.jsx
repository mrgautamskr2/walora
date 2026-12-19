import { useId } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { formatCompactCurrency, formatCurrency } from '../../utils/formatCurrency';
import { Skeleton } from '../common/Loader';
import EmptyState from '../common/EmptyState';

function BarTooltip({ active, payload, currency }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__label">{item.fullLabel || item.label}</p>
      <p className="chart-tooltip__value">{formatCurrency(item.total, currency)}</p>
      <p className="chart-tooltip__meta">
        {item.count} expense{item.count === 1 ? '' : 's'}
      </p>
    </div>
  );
}

/**
 * Generic bar-chart card. Callers pass pre-labelled items:
 * [{ label, fullLabel?, total, count }]
 */
export default function MonthlyBarChart({
  data = [],
  currency = 'INR',
  loading = false,
  title = 'Monthly spending',
  subtitle = '',
  headerRight = null,
  height = 250,
  highlightLast = false,
  highlightIndex = null,
  xInterval = 'preserveStartEnd',
  emptyText = 'No spending data for this period yet.',
}) {
  const gradientId = useId().replace(/:/g, '');
  const hasData = data.some((item) => Number(item.total) > 0);

  return (
    <section className="card chart-card">
      <header className="card__head">
        <div>
          <h2 className="card__title">{title}</h2>
          {subtitle && <p className="card__sub">{subtitle}</p>}
        </div>
        {headerRight}
      </header>

      {loading ? (
        <div className="chart-skeleton" style={{ height }}>
          <Skeleton width="100%" height="100%" radius={14} />
        </div>
      ) : !hasData ? (
        <EmptyState compact icon={BarChart3} title="Nothing to chart yet" description={emptyText} />
      ) : (
        <div className="chart-wrap" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 4, left: -10, bottom: 0 }} barCategoryGap="24%">
              <defs>
                <linearGradient id={`${gradientId}-active`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--chart-bar-active-top)' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--chart-bar-active-bottom)' }} />
                </linearGradient>
                <linearGradient id={`${gradientId}-muted`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--chart-bar-muted-top)' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--chart-bar-muted-bottom)' }} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="4 6" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                interval={xInterval}
                minTickGap={6}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={52}
                tickFormatter={(value) => formatCompactCurrency(value, currency)}
              />
              <Tooltip content={<BarTooltip currency={currency} />} cursor={{ fill: 'var(--chart-cursor)' }} />
              <Bar dataKey="total" radius={[8, 8, 4, 4]} maxBarSize={46}>
                {data.map((item, index) => {
                  const isActive =
                    highlightIndex !== null
                      ? index === highlightIndex
                      : highlightLast
                        ? index === data.length - 1
                        : true;
                  return (
                    <Cell
                      key={`${item.label}-${index}`}
                      fill={`url(#${gradientId}-${isActive ? 'active' : 'muted'})`}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
