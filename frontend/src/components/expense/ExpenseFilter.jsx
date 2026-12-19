import { CalendarDays, ChevronDown, RotateCcw, Search } from 'lucide-react';
import { EXPENSE_SORTS, PAYMENT_METHOD_NAMES, PERIOD_OPTIONS } from '../../utils/constants';
import { getPeriodRange } from '../../utils/calculateExpenses';
import { getTodayISO } from '../../utils/formatDate';

export default function ExpenseFilter({
  filters,
  onChange,
  onReset,
  categories = [],
  sort,
  onSortChange,
  isFiltered = false,
}) {
  const today = getTodayISO();

  const handlePeriod = (period) => {
    const range = getPeriodRange(period, today);
    onChange({ period, from: range.from, to: range.to });
  };

  const handleDate = (key, value) => {
    onChange({ [key]: value, period: 'custom' });
  };

  return (
    <section className="card card--pad filter-card" aria-label="Expense filters">
      <div className="filter-row filter-row--top">
        <div className="search-field">
          <Search size={17} className="search-field__icon" aria-hidden="true" />
          <input
            type="search"
            className="input search-field__input"
            placeholder="Search by description, category or payment method..."
            value={filters.search}
            onChange={(event) => onChange({ search: event.target.value })}
            aria-label="Search expenses"
          />
        </div>

        <div className="filter-field filter-field--sort">
          <label className="filter-field__label" htmlFor="expense-sort">
            Sort by
          </label>
          <div className="select-shell">
            <select
              id="expense-sort"
              className="input select"
              value={sort}
              onChange={(event) => onSortChange(event.target.value)}
            >
              {EXPENSE_SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown size={15} className="select-shell__icon" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="filter-periods" role="group" aria-label="Quick date ranges">
        {PERIOD_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`chip-btn${filters.period === option.value ? ' chip-btn--active' : ''}`}
            onClick={() => handlePeriod(option.value)}
          >
            {option.label}
          </button>
        ))}
        {filters.period === 'custom' && (
          <span className="chip-btn chip-btn--active chip-btn--static">
            <CalendarDays size={13} aria-hidden="true" /> Custom range
          </span>
        )}
      </div>

      <div className="filter-row filter-row--selects">
        <div className="filter-field">
          <label className="filter-field__label" htmlFor="filter-category">
            Category
          </label>
          <div className="select-shell">
            <select
              id="filter-category"
              className="input select"
              value={filters.categoryId}
              onChange={(event) => onChange({ categoryId: event.target.value })}
            >
              <option value="">All categories</option>
              <option value="uncategorized">Uncategorized</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <ChevronDown size={15} className="select-shell__icon" aria-hidden="true" />
          </div>
        </div>

        <div className="filter-field">
          <label className="filter-field__label" htmlFor="filter-method">
            Payment method
          </label>
          <div className="select-shell">
            <select
              id="filter-method"
              className="input select"
              value={filters.paymentMethod}
              onChange={(event) => onChange({ paymentMethod: event.target.value })}
            >
              <option value="">All methods</option>
              {PAYMENT_METHOD_NAMES.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
            <ChevronDown size={15} className="select-shell__icon" aria-hidden="true" />
          </div>
        </div>

        <div className="filter-field">
          <label className="filter-field__label" htmlFor="filter-from">
            From date
          </label>
          <input
            id="filter-from"
            type="date"
            className="input"
            value={filters.from}
            max={today}
            onChange={(event) => handleDate('from', event.target.value)}
          />
        </div>

        <div className="filter-field">
          <label className="filter-field__label" htmlFor="filter-to">
            To date
          </label>
          <input
            id="filter-to"
            type="date"
            className="input"
            value={filters.to}
            max={today}
            onChange={(event) => handleDate('to', event.target.value)}
          />
        </div>

        {isFiltered && (
          <button type="button" className="btn btn--ghost btn--sm filter-reset" onClick={onReset}>
            <RotateCcw size={15} aria-hidden="true" /> Reset filters
          </button>
        )}
      </div>
    </section>
  );
}
