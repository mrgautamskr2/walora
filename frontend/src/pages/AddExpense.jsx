import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Plus } from 'lucide-react';
import expenseService from '../services/expenseService';
import { useExpenses } from '../hooks/useExpenses';
import { useToast } from '../context/ToastContext';
import ExpenseForm from '../components/expense/ExpenseForm';
import { PageLoader } from '../components/common/Loader';

export default function AddExpense() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { notifyExpenseChange } = useExpenses();

  const [initialValues, setInitialValues] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  // When editing, load the expense and prefill the form
  useEffect(() => {
    if (!isEdit) {
      setInitialValues(null);
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    expenseService
      .getExpense(id)
      .then((res) => {
        if (cancelled) return;
        const expense = res.data.expense;
        setInitialValues({
          amount: String(expense.amount ?? ''),
          categoryId: expense.categoryId ? String(expense.categoryId) : '',
          description: expense.description || '',
          date: expense.date,
          paymentMethod: expense.paymentMethod || 'Cash',
        });
      })
      .catch((err) => {
        if (cancelled) return;
        showToast(err?.message || 'Expense not found.', 'error');
        navigate('/expenses', { replace: true });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isEdit, navigate, showToast]);

  const handleSubmit = useCallback(
    async (payload) => {
      setSubmitting(true);
      try {
        if (isEdit) {
          await expenseService.updateExpense(id, payload);
          showToast('Expense updated successfully.', 'success');
        } else {
          await expenseService.createExpense(payload);
          showToast('Expense added successfully.', 'success');
        }
        notifyExpenseChange();
        navigate(isEdit ? '/expenses' : '/dashboard');
      } catch (err) {
        setSubmitting(false);
        throw err;
      }
    },
    [id, isEdit, navigate, notifyExpenseChange, showToast]
  );

  if (loading) return <PageLoader label="Loading expense..." />;

  return (
    <div className="page-stack">
      <div className="page-bar">
        <div>
          <h2 className="page-bar__title">
            {isEdit ? 'Update this expense' : 'Record a new expense'}
          </h2>
          <p className="page-bar__sub">
            {isEdit
              ? 'Change any detail and save — your reports update automatically.'
              : 'Fill in the details on the left; the preview updates as you type.'}
          </p>
        </div>
        <Link to={isEdit ? '/expenses' : '/dashboard'} className="btn btn--ghost btn--sm">
          <ArrowLeft size={15} aria-hidden="true" /> {isEdit ? 'Back to expenses' : 'Back to dashboard'}
        </Link>
      </div>

      <ExpenseForm
        key={id || 'new'}
        initialValues={initialValues || undefined}
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel={isEdit ? 'Update expense' : 'Add expense'}
        submitIcon={isEdit ? Check : Plus}
        onCancel={() => navigate(-1)}
      />
    </div>
  );
}
