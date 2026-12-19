import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity, ArrowRight, ArrowUpRight, CalendarDays, CreditCard, Flame, History, Info,
  Lightbulb, PieChart, Plus, PlusCircle, ReceiptText, Tags, TrendingUp, Wallet,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useExpenses } from '../hooks/useExpenses';
import { useToast } from '../context/ToastContext';
import reportService from '../services/reportService';
import EmptyState from '../components/common/EmptyState';
import CategoryIcon from '../components/common/CategoryIcon';
import { PageLoader } from '../components/common/Loader';
import MonthlyBarChart from '../components/charts/MonthlyBarChart';
import SpendingTrend from '../components/charts/SpendingTrend';
import ExpenseCard from '../components/expense/ExpenseCard';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate, formatMonthLabel, getTodayISO } from '../utils/formatDate';
import { getPaymentMeta } from '../utils/constants';
import { hexToRgba } from '../utils/color';

const RANGES = [
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
  { value: 365, label: '1 year' },
];

const INSIGHT_META = {
  start: { icon: Lightbulb, tone: 'emerald' },
  category: { icon: Tags, tone: 'emerald' },
  payment: { icon: CreditCard, tone: 'sky' },
  weekday: { icon: CalendarDays, tone: 'amber' },
  trend: { icon: TrendingUp, tone: 'violet' },
  peak: { icon: Flame, tone: 'rose' },
  average: { icon: Activity, tone: 'teal' },
};

const TOOLS = [
  { to: '/reports/monthly', label: 'Monthly report', text: 'Deep-dive into any month', icon: PieChart },
  { to: '/history', label: 'Expense history', text: 'Browse a day-by-day timeline', icon: History },
  { to: '/categories', label: 'Manage categories', text: 'Add, edit or remove categories', icon: Tags },
  { to: '/expenses/new', label: 'Add an expense', text: 'Log a new transaction', icon: PlusCircle },
];

export default function Analytics() {
  const { user } = useAuth();
  const { version } = useExpenses();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const currency = user?.currency || 'INR';
  const today = getTodayISO();

  const [days, setDays] = useState(90);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportService.getAnalytics(today, days);
      setAnalytics(res.data);
    } catch (err) {
      showToast(err?.message || 'Could not load analytics right now.', 'error');
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  }, [today, days, version, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const monthlyChartData = useMemo(
    () =>
      (analytics?.monthly || []).map((item) => ({
        label: formatMonthLabel(item.month, 'short', false),
        fullLabel: item.monthLabel || formatMonthLabel(item.month, 'long', true),
        total: item.total,
        count: item.count,
      })),
    [analytics]
  );

  const weekdayChartData = useMemo(
    () =>
      (analytics?.weekday || []).map((item) => ({
        label: item.label,
        fullLabel: item.label,
        total: item.total,
        count: item.count,
      })),
    [analytics]
  );

  const busiestWeekdayIndex = useMemo(() => {
    const list = analytics?.weekday || [];
    let best = -1;
    let bestTotal = 0;
    list.forEach((item, index) => {
      if (item.total > bestTotal) {
        best = index;
        bestTotal = item.total;
      }
    });
    return best >= 0 ? best : null;
  }, [analytics]);

  const totals = analytics?.totals;
  const totalAll = totals?.totalExpense || 0;
  const insights = analytics?.insights || [];
  const hasAnyExpense = (totals?.totalCount || 0) > 0;

  return (
    <div className="page-stack">
      {/* Toolbar */}
      <section className="card card--pad analytics-toolbar">
        <div className="analytics-toolbar__ranges">
          <span className="analytics-toolbar__label">Trend window</span>
          <div className="filter-periods" role="group" aria-label="Trend window">
            {RANGES.map((range) => (
              <button
                key={range.value}
                type="button"
                className={`chip-btn${days === range.value ? ' chip-btn--active' : ''}`}
                onClick={() => setDays(range.value)}
                aria-pressed={days === range.value}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
        <div className="analytics-toolbar__actions">
          <Link to="/reports/monthly" className="btn btn--secondary btn--sm">
            <PieChart size={15} aria-hidden="true" /> Monthly report
          </Link>
          <Link to="/expenses/new" className="btn btn--primary btn--sm">
            <Plus size={15} aria-hidden="true" /> Add expense
          </Link>
        </div>
      </section>

      {loading ? (
        <PageLoader label="Crunching your spending patterns..." />
      ) : !analytics ? (
        <div className="card card--pad">
          <EmptyState
            icon={Activity}
            title="Analytics unavailable"
            description="We could not load your analytics right now. Please try again."
            action={<button type="button" className="btn btn--primary" onClick={load}>Try again</button>}
          />
        </div>
      ) : (
        <>
          {/* Insights */}
          <section aria-label="Smart insights">
            <div className="section-head">
              <div>
                <h2 className="section-head__title">Smart insights</h2>
                <p className="section-head__sub">
                  Patterns Walora spotted across all {totals.totalCount} expense{totals.totalCount === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <div className="insights-grid">
              {insights.map((insight) => {
                const meta = INSIGHT_META[insight.type] || { icon: Info, tone: 'emerald' };
                const Icon = meta.icon;
                return (
                  <article className={`card card--pad insight-card insight-card--${meta.tone}`} key={insight.id}>
                    <span className="insight-card__icon">
                      <Icon size={19} aria-hidden="true" />
                    </span>
                    <h3 className="insight-card__title">{insight.title}</h3>
                    <p className="insight-card__text">{insight.description}</p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Key figures */}
          <section className="report-stats" aria-label="Lifetime figures">
            <article className="card card--pad mini-stat">
              <span className="mini-stat__icon mini-stat__icon--emerald">
                <Wallet size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="mini-stat__label">Total tracked</p>
                <p className="mini-stat__value">{formatCurrency(totals.totalExpense, currency)}</p>
                <p className="mini-stat__meta">
                  {totals.totalCount} expense{totals.totalCount === 1 ? '' : 's'} all time
                </p>
              </div>
            </article>
            <article className="card card--pad mini-stat">
              <span className="mini-stat__icon mini-stat__icon--violet">
                <TrendingUp size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="mini-stat__label">Average monthly spend</p>
                <p className="mini-stat__value">{formatCurrency(totals.averageMonthly, currency)}</p>
                <p className="mini-stat__meta">Across active months</p>
              </div>
            </article>
            <article className="card card--pad mini-stat">
              <span className="mini-stat__icon mini-stat__icon--amber">
                <CalendarDays size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="mini-stat__label">Highest spending day</p>
                <p className="mini-stat__value">
                  {totals.highestDay ? formatCurrency(totals.highestDay.total, currency) : '—'}
                </p>
                <p className="mini-stat__meta">
                  {totals.highestDay ? formatDate(totals.highestDay.date, 'medium') : 'No spending yet'}
                </p>
              </div>
            </article>
            <article className="card card--pad mini-stat">
              <span className="mini-stat__icon mini-stat__icon--sky">
                <Activity size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="mini-stat__label">Average per active day</p>
                <p className="mini-stat__value">{formatCurrency(totals.avgPerActiveDay, currency)}</p>
                <p className="mini-stat__meta">
                  Over {totals.activeDays} active day{totals.activeDays === 1 ? '' : 's'}
                </p>
              </div>
            </article>
          </section>

          {/* Monthly bars + weekday bars */}
          <div className="dash-grid dash-grid--charts">
            <MonthlyBarChart
              data={monthlyChartData}
              currency={currency}
              title="Monthly spending"
              subtitle="Your last 12 months at a glance"
              highlightLast
              emptyText="Add expenses across a few months to compare your monthly spending."
            />
            <MonthlyBarChart
              data={weekdayChartData}
              currency={currency}
              title="Spending by weekday"
              subtitle="Which days cost you the most"
              highlightIndex={busiestWeekdayIndex}
              xInterval={0}
              height={250}
              emptyText="Add a few expenses to see your weekday pattern."
            />
          </div>

          {/* Daily trend */}
          <SpendingTrend
            data={analytics.trend?.items || []}
            currency={currency}
            title={`Spending trend · last ${days} days`}
            subtitle="Daily totals across your selected trend window"
            height={280}
            emptyText={`No expenses recorded in the last ${days} days.`}
          />

          {/* Categories + payment methods */}
          <div className="dash-grid dash-grid--lower">
            <section className="card card--pad breakdown-card">
              <header className="card__head">
                <div>
                  <h2 className="card__title">Category breakdown</h2>
                  <p className="card__sub">All-time spending grouped by category</p>
                </div>
              </header>

              {analytics.categories.length === 0 ? (
                <EmptyState
                  compact
                  icon={Tags}
                  title="No category data yet"
                  description="Add an expense to see which categories take the biggest share."
                />
              ) : (
                <div className="category-overview__list">
                  {analytics.categories.map((item) => {
                    const width = totalAll > 0 ? Math.max(3, Math.min(100, (item.total / totalAll) * 100)) : 0;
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
                            <span className="progress__bar" style={{ width: `${width}%`, background: item.color }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="card card--pad method-card">
              <header className="card__head">
                <div>
                  <h2 className="card__title">Payment methods</h2>
                  <p className="card__sub">How you usually pay, all time</p>
                </div>
              </header>

              {analytics.paymentMethods.length === 0 ? (
                <EmptyState
                  compact
                  icon={CreditCard}
                  title="No payments recorded"
                  description="Add an expense to see which payment methods you use most."
                />
              ) : (
                <ul className="method-list">
                  {analytics.paymentMethods.map((item) => {
                    const meta = getPaymentMeta(item.method);
                    return (
                      <li className="method-row" key={item.method}>
                        <span
                          className="method-row__icon"
                          style={{ background: hexToRgba(meta.color, 0.14), color: meta.color }}
                        >
                          <CategoryIcon name={meta.icon} size={18} />
                        </span>
                        <div className="method-row__body">
                          <div className="method-row__top">
                            <span className="method-row__name">
                              {item.method}
                              <small>
                                {item.count} expense{item.count === 1 ? '' : 's'}
                              </small>
                            </span>
                            <span className="method-row__amount">
                              {formatCurrency(item.total, currency)}
                              <small>{Math.round(item.percentage)}%</small>
                            </span>
                          </div>
                          <div className="progress">
                            <span
                              className="progress__bar"
                              style={{ width: `${Math.max(3, Math.min(100, item.percentage))}%`, background: meta.color }}
                            />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Top expenses + tools */}
          <div className="dash-grid dash-grid--lower">
            <section className="card card--pad top-expenses-card">
              <header className="card__head">
                <div>
                  <h2 className="card__title">Biggest expenses</h2>
                  <p className="card__sub">Your 5 largest transactions of all time</p>
                </div>
              </header>

              {analytics.topExpenses.length === 0 ? (
                <EmptyState
                  compact
                  icon={ReceiptText}
                  title="Nothing logged yet"
                  description="Add your first expense and your biggest transactions will show up here."
                />
              ) : (
                <div className="expense-list top-expenses-card__list">
                  {analytics.topExpenses.map((expense) => (
                    <ExpenseCard
                      key={expense.id}
                      expense={expense}
                      currency={currency}
                      onEdit={(item) => navigate(`/expenses/${item.id}/edit`)}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="card card--pad tools-card">
              <header className="card__head">
                <div>
                  <h2 className="card__title">Keep exploring</h2>
                  <p className="card__sub">More ways to understand your money</p>
                </div>
              </header>
              <div className="tools-list">
                {TOOLS.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <Link to={tool.to} className="tool-link" key={tool.to}>
                      <span className="tool-link__icon">
                        <Icon size={18} aria-hidden="true" />
                      </span>
                      <span className="tool-link__body">
                        <strong>{tool.label}</strong>
                        <small>{tool.text}</small>
                      </span>
                      <ArrowUpRight size={16} className="tool-link__arrow" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
              {!hasAnyExpense && (
                <p className="tools-card__note">
                  <Info size={14} aria-hidden="true" /> Insights get sharper as you log more expenses.{' '}
                  <Link to="/expenses/new" className="card__link">
                    Add one now <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
