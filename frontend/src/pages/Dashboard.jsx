import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Flame, Plus, Sparkles, Target, TrendingUp } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useExpenses } from '../hooks/useExpenses';
import expenseService from '../services/expenseService';
import reportService from '../services/reportService';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate, formatMonthLabel, getGreeting, getTodayISO } from '../utils/formatDate';
import { getFirstName } from '../utils/user';
import TotalExpense from '../components/dashboard/TotalExpense';
import TodayExpense from '../components/dashboard/TodayExpense';
import MonthlyExpense from '../components/dashboard/MonthlyExpense';
import BudgetCard from '../components/dashboard/BudgetCard';
import RecentExpenses from '../components/dashboard/RecentExpenses';
import CategoryOverview from '../components/dashboard/CategoryOverview';
import SpendingTrend from '../components/charts/SpendingTrend';
import ExpensePieChart from '../components/charts/ExpensePieChart';
import MonthlyBarChart from '../components/charts/MonthlyBarChart';
import { Skeleton } from '../components/common/Loader';
import { hexToRgba } from '../utils/color';
import CategoryIcon from '../components/common/CategoryIcon';

const EMPTY_DATA = { summary: null, categoryReport: null, monthly: null, trend: null, recent: [] };

export default function Dashboard() {
  const { user } = useAuth();
  const { version } = useExpenses();
  const { showToast } = useToast();
  const currency = user?.currency || 'INR';
  const today = getTodayISO();

  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const hasLoadedRef = useRef(false);

  const load = useCallback(async () => {
    if (!hasLoadedRef.current) setLoading(true);
    try {
      const [summaryRes, categoryRes, monthlyRes, trendRes, recentRes] = await Promise.all([
        reportService.getSummary(today),
        reportService.getCategoryReport({ today }),
        reportService.getMonthlyTotals(6, today),
        reportService.getTrend(30, today),
        expenseService.listExpenses({ limit: 5, sort: 'date_desc' }),
      ]);
      setData({
        summary: summaryRes.data,
        categoryReport: categoryRes.data,
        monthly: monthlyRes.data,
        trend: trendRes.data,
        recent: recentRes.data.items,
      });
      hasLoadedRef.current = true;
    } catch (err) {
      showToast(err?.message || 'Could not load your dashboard right now.', 'error');
    } finally {
      setLoading(false);
    }
  }, [today, version, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const { summary, categoryReport, monthly, trend, recent } = data;
  const monthLabel = summary?.month ? formatMonthLabel(summary.month, 'long', true) : '';
  const monthlyChartData = (monthly?.months || []).map((item) => ({
    label: formatMonthLabel(item.month, 'short', false),
    fullLabel: formatMonthLabel(item.month, 'long', true),
    total: item.total,
    count: item.count,
  }));
  const greatestExpense = summary?.biggestExpense;

  return (
    <div className="page-stack">
      {/* Greeting banner */}
      <section className="welcome">
        <div className="welcome__text">
          <span className="welcome__date">
            <Sparkles size={14} aria-hidden="true" /> {formatDate(today, 'full')}
          </span>
          <h2 className="welcome__title">
            {getGreeting()}, {getFirstName(user?.name)}!
          </h2>
          <p className="welcome__sub">
            {summary?.monthCount
              ? `You have logged ${summary.monthCount} expense${summary.monthCount === 1 ? '' : 's'} worth ${formatCurrency(summary.monthExpense, currency)} in ${monthLabel}.`
              : `No expenses logged in ${monthLabel || 'this month'} yet. Add your first one to see insights here.`}
          </p>
        </div>
        <div className="welcome__actions">
          <Link to="/expenses/new" className="btn btn--primary">
            <Plus size={17} aria-hidden="true" /> Add expense
          </Link>
          <Link to="/reports/monthly" className="btn btn--secondary">
            Monthly report <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Stat cards */}
      <section className="stat-grid" aria-label="Key figures">
        <TotalExpense summary={summary} loading={loading} currency={currency} />
        <TodayExpense summary={summary} loading={loading} currency={currency} />
        <MonthlyExpense summary={summary} loading={loading} currency={currency} />
        <BudgetCard summary={summary} loading={loading} currency={currency} />
      </section>

      {/* Trend + category pie */}
      <div className="dash-grid dash-grid--charts">
        <SpendingTrend
          data={trend?.items || []}
          currency={currency}
          loading={loading}
          title="Spending trend"
          subtitle="Daily spending over the last 30 days"
        />
        <ExpensePieChart
          data={categoryReport?.items || []}
          total={categoryReport?.total || 0}
          currency={currency}
          loading={loading}
          title="Spending by category"
          subtitle={monthLabel ? `${monthLabel}` : 'This month'}
          emptyText="Add expenses this month to see how your spending splits across categories."
        />
      </div>

      {/* Monthly bars + category overview */}
      <div className="dash-grid dash-grid--lower">
        <MonthlyBarChart
          data={monthlyChartData}
          currency={currency}
          loading={loading}
          title="Monthly spending"
          subtitle="How your spending compares over the last 6 months"
          highlightLast
          emptyText="Add expenses across a few months to compare your monthly spending."
        />
        <CategoryOverview
          report={categoryReport}
          loading={loading}
          currency={currency}
          monthLabel={monthLabel}
        />
      </div>

      {/* Recent expenses + quick glance */}
      <div className="dash-grid dash-grid--lower">
        <RecentExpenses expenses={recent} loading={loading} currency={currency} />
        <section className="card glance-card">
          <header className="card__head">
            <div>
              <h2 className="card__title">At a glance</h2>
              <p className="card__sub">A few numbers worth knowing</p>
            </div>
          </header>

          {loading ? (
            <div className="glance-list">
              {Array.from({ length: 4 }).map((_, index) => (
                <div className="glance-item" key={index}>
                  <Skeleton width={38} height={38} radius={12} />
                  <div className="glance-item__body">
                    <Skeleton width="52%" height={12} />
                    <Skeleton width="34%" height={15} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <ul className="glance-list">
              <li className="glance-item">
                <span className="glance-item__icon glance-item__icon--emerald">
                  <TrendingUp size={17} aria-hidden="true" />
                </span>
                <div className="glance-item__body">
                  <span className="glance-item__label">Average per day this month</span>
                  <strong>{formatCurrency(summary?.avgPerDay || 0, currency)}</strong>
                </div>
              </li>
              <li className="glance-item">
                <span className="glance-item__icon glance-item__icon--sky">
                  <Sparkles size={17} aria-hidden="true" />
                </span>
                <div className="glance-item__body">
                  <span className="glance-item__label">Daily average · last 7 days</span>
                  <strong>{formatCurrency(summary?.dailyAvgLast7 || 0, currency)}</strong>
                </div>
              </li>
              <li className="glance-item">
                <span className="glance-item__icon glance-item__icon--amber">
                  <Flame size={17} aria-hidden="true" />
                </span>
                <div className="glance-item__body">
                  <span className="glance-item__label">Biggest expense</span>
                  <strong className="glance-item__value-row">
                    {greatestExpense ? formatCurrency(greatestExpense.amount, currency) : '—'}
                    {greatestExpense && (
                      <small>
                        {greatestExpense.description || greatestExpense.category?.name || 'Expense'} ·{' '}
                        {formatDate(greatestExpense.date, 'short')}
                      </small>
                    )}
                  </strong>
                </div>
              </li>
              <li className="glance-item">
                <span className="glance-item__icon glance-item__icon--violet">
                  <Target size={17} aria-hidden="true" />
                </span>
                <div className="glance-item__body">
                  <span className="glance-item__label">This week</span>
                  <strong>
                    {formatCurrency(summary?.weekExpense || 0, currency)}
                    <small className="glance-item__inline-note">
                      {' '}
                      · {summary?.weekCount || 0} expense{summary?.weekCount === 1 ? '' : 's'}
                    </small>
                  </strong>
                </div>
              </li>
            </ul>
          )}

          <div className="glance-card__foot">
            <Link to="/analytics" className="card__link">
              Explore analytics <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            {categoryReport?.items?.[0] && (
              <span
                className="glance-card__top"
                style={{
                  background: hexToRgba(categoryReport.items[0].color, 0.12),
                  color: categoryReport.items[0].color,
                }}
              >
                <CategoryIcon name={categoryReport.items[0].icon} size={14} />
                Top: {categoryReport.items[0].name}
              </span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
