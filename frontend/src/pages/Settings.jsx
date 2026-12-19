import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle, Check, ChevronDown, Cloud, Database, Download, KeyRound, LogOut, Moon,
  Settings as SettingsIcon, ShieldCheck, Sun, Trash2, UserRound, Wallet,
} from 'lucide-react';
import authService from '../services/authService';
import expenseService from '../services/expenseService';
import reportService from '../services/reportService';
import { useAuth } from '../hooks/useAuth';
import { useExpenses } from '../hooks/useExpenses';
import { useToast } from '../context/ToastContext';
import Button from '../components/common/Button';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Input from '../components/common/Input';
import { Skeleton } from '../components/common/Loader';
import { CURRENCIES } from '../utils/constants';
import { formatCurrency, getCurrencySymbol } from '../utils/formatCurrency';
import { getTodayISO } from '../utils/formatDate';
import { applyTheme, getTheme } from '../utils/theme';
import { exportExpensesToCsv } from '../utils/exportCsv';

export default function Settings() {
  const { user, updateUser, logout } = useAuth();
  const { version, notifyExpenseChange } = useExpenses();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [budget, setBudget] = useState(String(user?.monthlyBudget ?? 0));
  const [budgetError, setBudgetError] = useState('');
  const [saving, setSaving] = useState(false);

  const [theme, setTheme] = useState(() => getTheme());
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  const [exporting, setExporting] = useState(false);
  const [exportingAll, setExportingAll] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const displayCurrency = user?.currency || 'INR';

  useEffect(() => {
    setCurrency(user?.currency || 'INR');
    setBudget(String(user?.monthlyBudget ?? 0));
  }, [user?.currency, user?.monthlyBudget]);

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const res = await reportService.getSummary(getTodayISO());
      setSummary(res.data);
    } catch {
      setSummary(null);
    } finally {
      setSummaryLoading(false);
    }
  }, [version]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleTheme = (next) => {
    applyTheme(next);
    setTheme(next);
  };

  const handleSavePreferences = async (event) => {
    event.preventDefault();
    const raw = String(budget).trim();
    const value = raw === '' ? 0 : Number(raw);
    if (!Number.isFinite(value) || value < 0) {
      setBudgetError('Enter a valid budget of 0 or more.');
      return;
    }
    if (value > 1_000_000_000_000) {
      setBudgetError('Budget is too large.');
      return;
    }
    setBudgetError('');
    setSaving(true);
    try {
      const res = await authService.updateProfile({
        currency,
        monthlyBudget: Math.round(value * 100) / 100,
      });
      updateUser(res.data.user);
      showToast('Preferences saved successfully.', 'success');
      notifyExpenseChange();
    } catch (err) {
      showToast(err?.message || 'Could not save your preferences.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportAll = async () => {
    setExporting(true);
    try {
      const res = await expenseService.listExpenses({ page: 1, limit: 1000, sort: 'date_desc' });
      if (!res.data.items.length) {
        showToast('You have no expenses to export yet.', 'info');
        return;
      }
      exportExpensesToCsv(res.data.items, `walora-all-expenses-${getTodayISO()}.csv`);
      showToast(`Exported ${res.data.items.length} expense${res.data.items.length === 1 ? '' : 's'} to CSV.`, 'success');
    } catch (err) {
      showToast(err?.message || 'Could not export your expenses.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleExportCurrentMonth = async () => {
    setExportingAll(true);
    try {
      const today = getTodayISO();
      const month = today.slice(0, 7);
      const daysInMonth = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
      const res = await expenseService.listExpenses({
        page: 1,
        limit: 1000,
        sort: 'date_desc',
        from: `${month}-01`,
        to: `${month}-${String(daysInMonth).padStart(2, '0')}`,
      });
      if (!res.data.items.length) {
        showToast('You have no expenses recorded this month.', 'info');
        return;
      }
      exportExpensesToCsv(res.data.items, `walora-this-month-${month}.csv`);
      showToast(`Exported ${res.data.items.length} expense${res.data.items.length === 1 ? '' : 's'} from this month.`, 'success');
    } catch (err) {
      showToast(err?.message || 'Could not export this month\'s expenses.', 'error');
    } finally {
      setExportingAll(false);
    }
  };

  const handleClearAll = async () => {
    setClearing(true);
    try {
      const res = await expenseService.clearExpenses();
      showToast(res?.message || 'All expenses deleted.', 'success');
      setConfirmClear(false);
      notifyExpenseChange();
    } catch (err) {
      showToast(err?.message || 'Could not delete your expenses.', 'error');
    } finally {
      setClearing(false);
    }
  };

  const handleLogout = () => {
    logout();
    showToast('You have been signed out. See you soon!', 'info');
    navigate('/login', { replace: true });
  };

  const totalExpenseCount = summary?.totalCount || 0;
  const hasExpenses = totalExpenseCount > 0;

  return (
    <div className="settings-layout">
      <div className="settings-main">
        {/* Preferences */}
        <section className="card card--pad">
          <header className="card__head">
            <div>
              <h2 className="card__title">Preferences</h2>
              <p className="card__sub">Choose how amounts are shown and set your monthly budget.</p>
            </div>
            <span className="card__icon-badge">
              <SettingsIcon size={18} aria-hidden="true" />
            </span>
          </header>

          <form className="settings-form" onSubmit={handleSavePreferences} noValidate>
            <div className="form-grid-2">
              <div className="field">
                <label className="field__label" htmlFor="settings-currency">
                  Display currency
                </label>
                <div className="select-shell">
                  <select
                    id="settings-currency"
                    className="input select"
                    value={currency}
                    onChange={(event) => setCurrency(event.target.value)}
                  >
                    {CURRENCIES.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.code} — {item.label} ({item.symbol})
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} className="select-shell__icon" aria-hidden="true" />
                </div>
                <p className="field__hint">Used for all amounts, charts and reports in your account.</p>
              </div>

              <div className={`field${budgetError ? ' field--error' : ''}`}>
                <label className="field__label" htmlFor="settings-budget">
                  Monthly budget
                </label>
                <div className="amount-input amount-input--sm">
                  <span className="amount-input__currency">{getCurrencySymbol(currency)}</span>
                  <input
                    id="settings-budget"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="100"
                    placeholder="0"
                    value={budget}
                    onChange={(event) => {
                      setBudget(event.target.value);
                      setBudgetError('');
                    }}
                    aria-invalid={budgetError ? 'true' : undefined}
                  />
                </div>
                {budgetError ? (
                  <p className="field__error" role="alert">
                    {budgetError}
                  </p>
                ) : (
                  <p className="field__hint">Set 0 to turn budget tracking off.</p>
                )}
              </div>
            </div>

            <div className="settings-form__actions">
              <Button type="submit" icon={Check} loading={saving}>
                Save preferences
              </Button>
            </div>
          </form>
        </section>

        {/* Appearance */}
        <section className="card card--pad">
          <header className="card__head">
            <div>
              <h2 className="card__title">Appearance</h2>
              <p className="card__sub">Pick the theme that feels right for your eyes.</p>
            </div>
          </header>

          <div className="theme-options" role="group" aria-label="Theme">
            <button
              type="button"
              className={`theme-option${theme === 'light' ? ' theme-option--active' : ''}`}
              onClick={() => handleTheme('light')}
              aria-pressed={theme === 'light'}
            >
              <span className="theme-option__preview theme-option__preview--light" aria-hidden="true">
                <span className="theme-option__bar" />
                <span className="theme-option__card" />
                <span className="theme-option__card theme-option__card--accent" />
              </span>
              <span className="theme-option__label">
                <Sun size={16} aria-hidden="true" /> Light
                {theme === 'light' && <Check size={16} className="theme-option__check" aria-hidden="true" />}
              </span>
            </button>
            <button
              type="button"
              className={`theme-option${theme === 'dark' ? ' theme-option--active' : ''}`}
              onClick={() => handleTheme('dark')}
              aria-pressed={theme === 'dark'}
            >
              <span className="theme-option__preview theme-option__preview--dark" aria-hidden="true">
                <span className="theme-option__bar" />
                <span className="theme-option__card" />
                <span className="theme-option__card theme-option__card--accent" />
              </span>
              <span className="theme-option__label">
                <Moon size={16} aria-hidden="true" /> Dark
                {theme === 'dark' && <Check size={16} className="theme-option__check" aria-hidden="true" />}
              </span>
            </button>
          </div>
          <p className="settings-note">Your theme choice is saved on this device.</p>
        </section>

        {/* Data management */}
        <section className="card card--pad">
          <header className="card__head">
            <div>
              <h2 className="card__title">Data management</h2>
              <p className="card__sub">Export a copy of your expenses or start fresh.</p>
            </div>
            <span className="card__icon-badge">
              <Database size={18} aria-hidden="true" />
            </span>
          </header>

          <div className="data-summary">
            {summaryLoading ? (
              <>
                <Skeleton width={54} height={54} radius={16} />
                <div className="data-summary__body">
                  <Skeleton width={140} height={14} />
                  <Skeleton width={200} height={22} />
                </div>
              </>
            ) : (
              <>
                <span className="data-summary__icon">
                  <Wallet size={22} aria-hidden="true" />
                </span>
                <div className="data-summary__body">
                  <p className="data-summary__label">Recorded so far</p>
                  <p className="data-summary__value">
                    {formatCurrency(summary?.totalExpense || 0, displayCurrency)}
                  </p>
                  <p className="data-summary__meta">
                    {totalExpenseCount} expense{totalExpenseCount === 1 ? '' : 's'} across{' '}
                    {summary?.totalCount ? 'all time' : 'your account'}
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="data-actions">
            <div className="data-action">
              <div>
                <p className="data-action__title">Export all expenses</p>
                <p className="data-action__text">Download every expense as a CSV spreadsheet (up to 1000 rows).</p>
              </div>
              <Button variant="secondary" size="sm" icon={Download} loading={exporting} onClick={handleExportAll}>
                Export CSV
              </Button>
            </div>
            <div className="data-action">
              <div>
                <p className="data-action__title">Export this month</p>
                <p className="data-action__text">Download only the expenses recorded in the current month.</p>
              </div>
              <Button variant="secondary" size="sm" icon={Download} loading={exportingAll} onClick={handleExportCurrentMonth}>
                Export month
              </Button>
            </div>
            <div className="data-action data-action--danger">
              <div>
                <p className="data-action__title">Delete all expenses</p>
                <p className="data-action__text">
                  Removes every expense permanently. Categories and your account stay intact.
                </p>
              </div>
              <Button
                variant="danger"
                size="sm"
                icon={Trash2}
                disabled={!hasExpenses || summaryLoading}
                onClick={() => setConfirmClear(true)}
              >
                Delete all
              </Button>
            </div>
          </div>
        </section>
      </div>

      <aside className="settings-side">
        {/* Account */}
        <section className="card card--pad">
          <header className="card__head">
            <div>
              <h2 className="card__title">Account</h2>
              <p className="card__sub">Signed in as {user?.email}</p>
            </div>
          </header>
          <div className="account-links">
            <Link to="/profile" className="account-link">
              <span className="account-link__icon">
                <UserRound size={17} aria-hidden="true" />
              </span>
              <span className="account-link__body">
                <strong>Edit profile</strong>
                <small>Name and email address</small>
              </span>
            </Link>
            <Link to="/profile" className="account-link">
              <span className="account-link__icon">
                <KeyRound size={17} aria-hidden="true" />
              </span>
              <span className="account-link__body">
                <strong>Change password</strong>
                <small>Update your sign-in password</small>
              </span>
            </Link>
            <button type="button" className="account-link account-link--danger" onClick={handleLogout}>
              <span className="account-link__icon">
                <LogOut size={17} aria-hidden="true" />
              </span>
              <span className="account-link__body">
                <strong>Sign out</strong>
                <small>End this session on this device</small>
              </span>
            </button>
          </div>
        </section>

        {/* Privacy / about */}
        <section className="card card--pad settings-about">
          <span className="settings-about__icon">
            <Cloud size={20} aria-hidden="true" />
          </span>
          <h3 className="settings-about__title">Private to your account</h3>
          <p className="settings-about__text">
            Every expense, category and budget you save is tied to your login, so only you can see
            it. Export your data any time from this page.
          </p>
          <p className="settings-about__meta">
            <ShieldCheck size={14} aria-hidden="true"/> Walora · Personal Expense Tracker v1.0
          </p>
        </section>
      </aside>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => {
          if (!clearing) setConfirmClear(false);
        }}
        onConfirm={handleClearAll}
        title="Delete all expenses?"
        confirmLabel={clearing ? 'Deleting...' : 'Yes, delete everything'}
        loading={clearing}
        icon={AlertTriangle}
        description={
          <>
            <p>
              This will permanently delete all{' '}
              <strong>
                {totalExpenseCount} expense{totalExpenseCount === 1 ? '' : 's'}
              </strong>{' '}
              worth {formatCurrency(summary?.totalExpense || 0, displayCurrency)}.
            </p>
            <p className="confirm-dialog__note">
              Your categories and account will stay, but this action cannot be undone.
            </p>
          </>
        }
      />
    </div>
  );
}
