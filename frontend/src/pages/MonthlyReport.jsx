import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity, ArrowDownRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Download,
  Flame, Minus, Plus, ReceiptText, Target, TrendingUp, Wallet,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useExpenses } from '../hooks/useExpenses';
import { useToast } from '../context/ToastContext';
import reportService from '../services/reportService';
import expenseService from '../services/expenseService';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import CategoryIcon from '../components/common/CategoryIcon';
import { PageLoader } from '../components/common/Loader';
import MonthlyBarChart from '../components/charts/MonthlyBarChart';
import ExpensePieChart from '../components/charts/ExpensePieChart';
import ExpenseCard from '../components/expense/ExpenseCard';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate, formatMonthLabel, getTodayISO } from '../utils/formatDate';
import { shiftMonthKey } from '../utils/calculateExpenses';
import { getPaymentMeta } from '../utils/constants';
import { hexToRgba } from '../utils/color';
import { exportExpensesToCsv } from '../utils/exportCsv';

function ChangeChip({ percent, size = 'md' }) {
  if (percent === null || percent === undefined) {
    return <span className={`trend-chip trend-chip--flat${size === 'lg' ? ' trend-chip--lg' : ''}`}>New</span>;
  }
  const direction = percent > 0 ? 'up' : percent < 0 ? 'down' : 'flat';
  const Icon = direction === 'up' ? ArrowUpRight : direction === 'down' ? ArrowDownRight : Minus;
  return (
    <span className={`trend-chip trend-chip--${direction}${size === 'lg' ? ' trend-chip--lg' : ''}`}>
      <Icon size={size === 'lg' ? 16 : 13} aria-hidden="true" />
      {percent > 0 ? '+' : ''}
      {Math.abs(percent)}% vs last month
    </span>
  );
}

export default function MonthlyReport() {
  const { user } = useAuth();
  const { version } = useExpenses();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const currency = user?.currency || 'INR';
  const today = getTodayISO();
  const currentMonth = today.slice(0, 7);

  const [month, setMonth] = useState(currentMonth);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportService.getMonthlyReport(month, today);
      setReport(res.data);
    } catch (err) {
      showToast(err?.message || 'Could not load the monthly report.', 'error');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [month, today, version, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const pieData = useMemo(
    () =>
      (report?.categories || []).map((item) => ({
        name: item.name,
        total: item.total,
        count: item.count,
        color: item.color,
        percentage: item.percentage,
        icon: item.icon,
      })),
    [report]
  );

  const dailyChartData = useMemo(
    () =>
      (report?.daily || []).map((item) => ({
        label: String(item.day),
        fullLabel: `${item.day} ${formatMonthLabel(report.month, 'short', true)}`,
        total: item.total,
        count: item.count,
      })),
    [report]
  );

  const handleExport = async () => {
    if (!report) return;
    setExporting(true);
    try {
      const res = await expenseService.listExpenses({
        from: report.from,
        to: report.to,
        limit: 1000,
        page: 1,
        sort: 'date_desc',
      });
      if (!res.data.items.length) {
        showToast(`No expenses found in ${report.monthLabel}.`, 'info');
        return;
      }
      exportExpensesToCsv(res.data.items, `walora-report-${report.month}.csv`);
      showToast(`Exported ${res.data.items.length} expense${res.data.items.length === 1 ? '' : 's'} from ${report.monthLabel}.`, 'success');
    } catch (err) {
      showToast(err?.message || 'Could not export the report right now.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const canGoNext = month < currentMonth;
  const totals = report?.totals;
  const budget = report?.budget;
  const peakDay = report?.peakDay;
  const topExpense = totals?.biggestExpense;
  const peakIndex = peakDay && peakDay.total > 0 ? peakDay.day - 1 : null;
  const budgetWidth = budget?.usedPercent != null ? Math.max(0, Math.min(100, budget.usedPercent)) : 0;

  return (
    <div className="page-stack">
      {/* Month selector + actions */}
      <section className="card card--pad report-toolbar">
        <div className="month-nav">
          <button
            type="button"
            className="icon-btn icon-btn--bordered"
            onClick={() => setMonth((prev) => shiftMonthKey(prev, -1))}
            aria-label="Previous month"
          >
            <ChevronLeft size={18} />
          </button>
          <label className="month-nav__display">
            <span className="month-nav__label">
              <CalendarDays size={15} aria-hidden="true" /> Report month
            </span>
            <input
              type="month"
              className="month-nav__input"
              value={month}
              max={currentMonth}
              onChange={(event) => {
                if (event.target.value) setMonth(event.target.value);
              }}
              aria-label="Choose report month"
            />
          </label>
          <button
            type="button"
            className="icon-btn icon-btn--bordered"
            onClick={() => setMonth((prev) => shiftMonthKey(prev, 1))}
            disabled={!canGoNext}
            aria-label="Next month"
          >
            <ChevronRight size={18} />
          </button>
          {month !== currentMonth && (
            <button type="button" className="chip-btn" onClick={() => setMonth(currentMonth)}>
              Jump to this month
            </button>
          )}
        </div>
        <div className="report-toolbar__actions">
          <Button variant="secondary" icon={Download} loading={exporting} disabled={!report || loading} onClick={handleExport}>
            Export CSV
          </Button>
          <Link to="/expenses/new" className="btn btn--primary">
            <Plus size={16} aria-hidden="true" /> Add expense
          </Link>
        </div>
      </section>

      {loading ? (
        <PageLoader label={`Loading ${formatMonthLabel(month, 'long', true)} report...`} />
      ) : !report ? (
        <div className="card card--pad">
          <EmptyState
            icon={ReceiptText}
            title="Report unavailable"
            description="We could not load this month's report. Please try again."
            action={<Button onClick={load}>Try again</Button>}
          />
        </div>
      ) : (
        <>
          {/* Hero + budget */}
          <div className="report-hero">
            <section className="card report-hero__main">
              <span className="report-hero__orb report-hero__orb--a" aria-hidden="true" />
              <span className="report-hero__orb report-hero__orb--b" aria-hidden="true" />
              <div className="report-hero__top">
                <div>
                  <span className="report-hero__eyebrow">Monthly report</span>
                  <h2 className="report-hero__title">{report.monthLabel}</h2>
                  <p className="report-hero__range">
                    {formatDate(report.from, 'medium')} – {formatDate(report.to, 'medium')} ·{' '}
                    {totals.count} expense{totals.count === 1 ? '' : 's'}
                  </p>
                </div>
                <ChangeChip percent={report.previous.changePercent} size="lg" />
              </div>

              <p className="report-hero__amount">{formatCurrency(totals.total, currency)}</p>
              <p className="report-hero__compare">
                {report.previous.total > 0
                  ? `${report.previous.changeAmount >= 0 ? '+' : '−'}${formatCurrency(Math.abs(report.previous.changeAmount), currency)} compared with ${report.previous.monthLabel} (${formatCurrency(report.previous.total, currency)})`
                  : `No expenses were recorded in ${report.previous.monthLabel}.`}
              </p>

              <div className="report-hero__chips">
                <span className="report-chip">
                  <Wallet size={14} aria-hidden="true" /> Avg/day {formatCurrency(totals.avgPerDay, currency)}
                </span>
                <span className="report-chip">
                  <ReceiptText size={14} aria-hidden="true" /> Avg/expense {formatCurrency(totals.avgPerExpense, currency)}
                </span>
                <span className="report-chip">
                  <Activity size={14} aria-hidden="true" /> {totals.activeDays} active day{totals.activeDays === 1 ? '' : 's'}
                </span>
              </div>
            </section>

            <section className="card report-budget">
              <header className="card__head">
                <div>
                  <h2 className="card__title">Budget health</h2>
                  <p className="card__sub">How {report.monthLabel} compares to your budget</p>
                </div>
                <span
                  className={`report-budget__icon${budget.isOver ? ' report-budget__icon--over' : ''}`}
                  aria-hidden="true"
                >
                  <Target size={19} />
                </span>
              </header>

              {!budget.monthlyBudget ? (
                <div className="report-budget__empty">
                  <p className="report-budget__empty-title">No monthly budget set</p>
                  <p className="report-budget__empty-text">
                    Set a monthly limit in settings to see how much of it you used this month.
                  </p>
                  <Link to="/settings" className="btn btn--soft btn--sm">
                    Set monthly budget
                  </Link>
                </div>
              ) : (
                <>
                  <div className="report-budget__row">
                    <div>
                      <p className="report-budget__label">Monthly budget</p>
                      <p className="report-budget__value">{formatCurrency(budget.monthlyBudget, currency)}</p>
                    </div>
                    <div className="report-budget__right">
                      <p className="report-budget__label">Used</p>
                      <p className={`report-budget__pct${budget.isOver ? ' report-budget__pct--over' : ''}`}>
                        {Math.round(budget.usedPercent)}%
                      </p>
                    </div>
                  </div>
                  <div
                    className={`budget-bar budget-bar--lg${budget.isOver ? ' budget-bar--over' : ''}`}
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(budget.usedPercent)}
                    aria-label="Budget used"
                  >
                    <span className="budget-bar__fill" style={{ width: `${budgetWidth}%` }} />
                  </div>
                  <p className={`report-budget__note${budget.isOver ? ' report-budget__note--over' : ''}`}>
                    {budget.isOver
                      ? `You are over budget by ${formatCurrency(Math.abs(budget.remaining), currency)}.`
                      : `${formatCurrency(budget.remaining, currency)} still available for ${report.monthLabel}.`}
                  </p>
                </>
              )}
            </section>
          </div>

          {/* Mini stats */}
          <section className="report-stats">
            <article className="card card--pad mini-stat">
              <span className="mini-stat__icon mini-stat__icon--emerald">
                <CalendarDays size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="mini-stat__label">Average per day</p>
                <p className="mini-stat__value">{formatCurrency(totals.avgPerDay, currency)}</p>
                <p className="mini-stat__meta">Across {report.daysInMonth} days</p>
              </div>
            </article>
            <article className="card card--pad mini-stat">
              <span className="mini-stat__icon mini-stat__icon--sky">
                <ReceiptText size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="mini-stat__label">Average per expense</p>
                <p className="mini-stat__value">{formatCurrency(totals.avgPerExpense, currency)}</p>
                <p className="mini-stat__meta">{totals.count} expense{totals.count === 1 ? '' : 's'}</p>
              </div>
            </article>
            <article className="card card--pad mini-stat">
              <span className="mini-stat__icon mini-stat__icon--amber">
                <TrendingUp size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="mini-stat__label">Peak spending day</p>
                <p className="mini-stat__value">
                  {peakDay && peakDay.total > 0 ? formatCurrency(peakDay.total, currency) : '—'}
                </p>
                <p className="mini-stat__meta">
                  {peakDay && peakDay.total > 0
                    ? `${formatDate(peakDay.date, 'medium')} · ${peakDay.count} expense${peakDay.count === 1 ? '' : 's'}`
                    : 'No spending recorded'}
                </p>
              </div>
            </article>
            <article className="card card--pad mini-stat">
              <span className="mini-stat__icon mini-stat__icon--rose">
                <Flame size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="mini-stat__label">Biggest expense</p>
                <p className="mini-stat__value">
                  {topExpense ? formatCurrency(topExpense.amount, currency) : '—'}
                </p>
                <p className="mini-stat__meta">
                  {topExpense
                    ? `${topExpense.description || topExpense.category?.name || 'Expense'} · ${formatDate(topExpense.date, 'short')}`
                    : 'No expenses yet'}
                </p>
              </div>
            </article>
          </section>

          {/* Daily bars */}
          <MonthlyBarChart
            data={dailyChartData}
            currency={currency}
            title="Daily spending"
            subtitle={`Day-by-day totals for ${report.monthLabel}`}
            height={280}
            highlightIndex={peakIndex}
            xInterval={report.daysInMonth > 20 ? 3 : 0}
            emptyText={`No expenses recorded in ${report.monthLabel}.`}
            headerRight={
              peakDay && peakDay.total > 0 ? (
                <span className="chart-pill">
                  Peak <strong>{formatCurrency(peakDay.total, currency)}</strong> · {formatDate(peakDay.date, 'short')}
                </span>
              ) : null
            }
          />

          {/* Pie + payment methods */}
          <div className="dash-grid dash-grid--charts">
            <ExpensePieChart
              data={pieData}
              total={totals.total}
              currency={currency}
              title="Category split"
              subtitle={`Where your money went in ${report.monthLabel}`}
              emptyText={`No category spending recorded in ${report.monthLabel}.`}
            />

            <section className="card card--pad method-card">
              <header className="card__head">
                <div>
                  <h2 className="card__title">Payment methods</h2>
                  <p className="card__sub">How you paid in {report.monthLabel}</p>
                </div>
              </header>

              {report.paymentMethods.length === 0 ? (
                <EmptyState
                  compact
                  icon={Wallet}
                  title="No payments recorded"
                  description="Add an expense to see which payment methods you use most."
                />
              ) : (
                <ul className="method-list">
                  {report.paymentMethods.map((item) => {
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

          {/* Full category breakdown + top expenses */}
          <div className="dash-grid dash-grid--lower">
            <section className="card card--pad breakdown-card">
              <header className="card__head">
                <div>
                  <h2 className="card__title">Category breakdown</h2>
                  <p className="card__sub">
                    {report.categories.length} categor{report.categories.length === 1 ? 'y' : 'ies'} used in {report.monthLabel}
                  </p>
                </div>
              </header>

              {report.categories.length === 0 ? (
                <EmptyState
                  compact
                  icon={ReceiptText}
                  title="No category data"
                  description={`Nothing was recorded in ${report.monthLabel}.`}
                />
              ) : (
                <div className="category-overview__list">
                  {report.categories.map((item) => {
                    const width = totals.total > 0 ? Math.max(3, Math.min(100, (item.total / totals.total) * 100)) : 0;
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

            <section className="card card--pad top-expenses-card">
              <header className="card__head">
                <div>
                  <h2 className="card__title">Top expenses</h2>
                  <p className="card__sub">The 5 biggest transactions in {report.monthLabel}</p>
                </div>
              </header>

              {report.topExpenses.length === 0 ? (
                <EmptyState
                  compact
                  icon={ReceiptText}
                  title="No expenses this month"
                  description="Add an expense to see your biggest transactions here."
                  action={
                    <Link to="/expenses/new" className="btn btn--primary btn--sm">
                      <Plus size={15} aria-hidden="true" /> Add expense
                    </Link>
                  }
                />
              ) : (
                <div className="expense-list top-expenses-card__list">
                  {report.topExpenses.map((expense) => (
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
          </div>
        </>
      )}
    </div>
  );
}
