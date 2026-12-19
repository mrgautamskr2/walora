import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CalendarDays, Check, PencilLine, Tags } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useExpenses } from '../../hooks/useExpenses';
import { formatCurrency, getCurrencySymbol } from '../../utils/formatCurrency';
import { formatDate, getRelativeLabel, getTodayISO } from '../../utils/formatDate';
import { PAYMENT_METHODS, QUICK_AMOUNTS, getPaymentMeta } from '../../utils/constants';
import { hexToRgba } from '../../utils/color';
import Button from '../common/Button';
import Input from '../common/Input';
import CategoryIcon from '../common/CategoryIcon';
import { Skeleton } from '../common/Loader';

const EMPTY_FORM = {
  amount: '',
  categoryId: '',
  description: '',
  date: getTodayISO(),
  paymentMethod: 'UPI',
};

export default function ExpenseForm({
  initialValues,
  onSubmit,
  submitting = false,
  submitLabel = 'Add expense',
  submitIcon: SubmitIcon = Check,
  onCancel,
  cancelLabel = 'Cancel',
}) {
  const { categories, categoriesLoading } = useExpenses();
  const { user } = useAuth();
  const currency = user?.currency || 'INR';
  const today = getTodayISO();

  const [form, setForm] = useState(() => ({ ...EMPTY_FORM, ...(initialValues || {}) }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const update = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(patch).forEach((key) => delete next[key]);
      return next;
    });
    setFormError('');
  };

  const selectedCategory = useMemo(
    () => categories.find((category) => String(category.id) === String(form.categoryId)) || null,
    [categories, form.categoryId]
  );
  const amountNumber = Number(form.amount);
  const previewAmount = Number.isFinite(amountNumber) && amountNumber > 0 ? amountNumber : 0;
  const methodMeta = getPaymentMeta(form.paymentMethod);

  const validate = () => {
    const next = {};
    if (form.amount === '' || form.amount === null || form.amount === undefined) {
      next.amount = 'Enter an amount.';
    } else if (!Number.isFinite(amountNumber) || amountNumber <= 0) {
      next.amount = 'Amount must be greater than 0.';
    } else if (amountNumber > 1000000000) {
      next.amount = 'Amount is too large.';
    }
    if (!form.categoryId) next.categoryId = 'Please choose a category.';
    if (!form.date) next.date = 'Please pick a date.';
    else if (form.date > today) next.date = 'Date cannot be in the future.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    try {
      await onSubmit({
        amount: Math.round(amountNumber * 100) / 100,
        categoryId: Number(form.categoryId),
        description: form.description.trim(),
        date: form.date,
        paymentMethod: form.paymentMethod,
      });
    } catch (err) {
      if (err?.errors) setErrors((prev) => ({ ...prev, ...err.errors }));
      setFormError(err?.message || 'Could not save the expense. Please try again.');
    }
  };

  return (
    <form className="expense-form" onSubmit={handleSubmit} noValidate>
      <div className="expense-form__grid">
        <div className="card card--pad expense-form__main">
          {formError && (
            <div className="inline-alert inline-alert--error" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="amount-date-row">
            <div className={`field${errors.amount ? ' field--error' : ''}`}>
              <label className="field__label" htmlFor="expense-amount">
                Amount <span className="field__req">*</span>
              </label>
              <div className="amount-input">
                <span className="amount-input__currency">{getCurrencySymbol(currency)}</span>
                <input
                  id="expense-amount"
                  name="amount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  autoComplete="off"
                  value={form.amount}
                  onChange={(event) => update({ amount: event.target.value })}
                  aria-invalid={errors.amount ? 'true' : undefined}
                />
              </div>
              {errors.amount ? (
                <p className="field__error" role="alert">
                  {errors.amount}
                </p>
              ) : null}
              <div className="quick-amounts" aria-label="Quick amounts">
                {QUICK_AMOUNTS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`chip-btn${Number(form.amount) === value ? ' chip-btn--active' : ''}`}
                    onClick={() => update({ amount: String(value) })}
                  >
                    +{formatCurrency(value, currency)}
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Date"
              id="expense-date"
              type="date"
              value={form.date}
              max={today}
              onChange={(event) => update({ date: event.target.value })}
              error={errors.date}
              required
              icon={CalendarDays}
            />
          </div>

          <div className="form-section">
            <div className="form-section__head">
              <div>
                <h3 className="form-section__title">
                  Category <span className="field__req">*</span>
                </h3>
                <p className="form-section__hint">What did you spend on?</p>
              </div>
              <Link to="/categories" className="card__link">
                Manage <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            {categoriesLoading && categories.length === 0 ? (
              <div className="category-picker">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} width="100%" height={46} radius={12} />
                ))}
              </div>
            ) : categories.length === 0 ? (
              <p className="form-section__empty">
                No categories yet. <Link to="/categories">Create a category</Link> to get started.
              </p>
            ) : (
              <div className="category-picker" role="group" aria-label="Category">
                {categories.map((category) => {
                  const active = String(category.id) === String(form.categoryId);
                  return (
                    <button
                      key={category.id}
                      type="button"
                      className={`category-option${active ? ' category-option--active' : ''}`}
                      style={
                        active
                          ? {
                              borderColor: category.color,
                              background: hexToRgba(category.color, 0.1),
                              boxShadow: `0 0 0 3px ${hexToRgba(category.color, 0.12)}`,
                            }
                          : undefined
                      }
                      onClick={() => update({ categoryId: String(category.id) })}
                      aria-pressed={active}
                    >
                      <span
                        className="category-option__icon"
                        style={{
                          background: hexToRgba(category.color, active ? 0.24 : 0.14),
                          color: category.color,
                        }}
                      >
                        <CategoryIcon name={category.icon} size={17} />
                      </span>
                      <span className="category-option__name">{category.name}</span>
                      {active && (
                        <Check size={15} className="category-option__check" style={{ color: category.color }} />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
            {errors.categoryId && (
              <p className="field__error" role="alert">
                {errors.categoryId}
              </p>
            )}
          </div>

          <div className="form-section">
            <Input
              label="Description"
              id="expense-description"
              placeholder="e.g. Weekly groceries, metro recharge..."
              value={form.description}
              onChange={(event) => update({ description: event.target.value })}
              error={errors.description}
              icon={PencilLine}
              maxLength={255}
              hint="Optional — a short note makes it easier to recognise later."
            />
          </div>

          <div className="form-section">
            <h3 className="form-section__title">Payment method</h3>
            <div className="method-picker" role="group" aria-label="Payment method">
              {PAYMENT_METHODS.map((method) => {
                const active = form.paymentMethod === method.name;
                return (
                  <button
                    key={method.name}
                    type="button"
                    className={`method-option${active ? ' method-option--active' : ''}`}
                    onClick={() => update({ paymentMethod: method.name })}
                    aria-pressed={active}
                  >
                    <span
                      className="method-option__icon"
                      style={{ color: method.color, background: hexToRgba(method.color, 0.13) }}
                    >
                      <CategoryIcon name={method.icon} size={16} />
                    </span>
                    {method.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="expense-form__actions">
            {onCancel && (
              <Button variant="secondary" onClick={onCancel}>
                {cancelLabel}
              </Button>
            )}
            <Button type="submit" loading={submitting} icon={SubmitIcon}>
              {submitLabel}
            </Button>
          </div>
        </div>

        <aside className="expense-form__aside">
          <div className="card card--pad preview-card">
            <span className="preview-card__eyebrow">Live preview</span>
            <div className="preview-card__top">
              <span
                className="preview-card__icon"
                style={{
                  background: hexToRgba(selectedCategory?.color || '#94a3b8', 0.15),
                  color: selectedCategory?.color || '#94a3b8',
                }}
              >
                <CategoryIcon name={selectedCategory?.icon || 'CircleDashed'} size={22} />
              </span>
              <div className="preview-card__text">
                <p className="preview-card__category">
                  {selectedCategory?.name || 'No category selected'}
                </p>
                <p className="preview-card__desc">{form.description.trim() || 'No description'}</p>
              </div>
            </div>
            <p className="preview-card__amount">{formatCurrency(previewAmount, currency)}</p>
            <div className="preview-card__meta">
              <span>
                <CalendarDays size={14} aria-hidden="true" />
                {form.date
                  ? `${getRelativeLabel(form.date, today)} · ${formatDate(form.date, 'medium')}`
                  : 'No date selected'}
              </span>
              <span>
                <CategoryIcon name={methodMeta.icon} size={14} /> {form.paymentMethod}
              </span>
            </div>
          </div>

          <div className="card card--pad tip-card">
            <h3 className="tip-card__title">
              <Tags size={16} aria-hidden="true" /> Quick tip
            </h3>
            <p>
              Small daily expenses add up fast. Log them on the same day to keep your reports
              accurate — you can always edit or delete an expense later.
            </p>
          </div>
        </aside>
      </div>
    </form>
  );
}
