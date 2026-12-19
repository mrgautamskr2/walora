import { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Tags, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useExpenses } from '../hooks/useExpenses';
import { useToast } from '../context/ToastContext';
import { CATEGORY_COLORS, CATEGORY_ICONS, DEFAULT_CATEGORY_FORM } from '../utils/constants';
import { formatCurrency } from '../utils/formatCurrency';
import { hexToRgba, readableTextColor } from '../utils/color';
import CategoryIcon from '../components/common/CategoryIcon';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import { Skeleton } from '../components/common/Loader';

export default function Categories() {
  const { user } = useAuth();
  const { categories, categoriesLoading, addCategory, editCategory, removeCategory, notifyExpenseChange, refreshCategories } =
    useExpenses();
  const { showToast } = useToast();
  const currency = user?.currency || 'INR';

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(DEFAULT_CATEGORY_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Refresh on first mount so spend stats are always current
  useEffect(() => {
    refreshCategories().catch(() => {});
  }, [refreshCategories]);

  const totalSpent = useMemo(
    () => categories.reduce((sum, category) => sum + (Number(category.totalSpent) || 0), 0),
    [categories]
  );
  const totalExpenses = useMemo(
    () => categories.reduce((sum, category) => sum + (Number(category.expenseCount) || 0), 0),
    [categories]
  );

  const openAdd = () => {
    setEditing(null);
    setForm(DEFAULT_CATEGORY_FORM);
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (category) => {
    setEditing(category);
    setForm({ name: category.name, icon: category.icon || 'Wallet', color: category.color || '#0e9f6e' });
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    const name = form.name.trim();
    if (!name) next.name = 'Category name is required.';
    else if (name.length > 40) next.name = 'Use 40 characters or fewer.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const payload = { name, icon: form.icon, color: form.color };
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await editCategory(editing.id, payload);
        showToast('Category updated successfully.', 'success');
      } else {
        await addCategory(payload);
        showToast('Category created successfully.', 'success');
      }
      setModalOpen(false);
      notifyExpenseChange();
    } catch (err) {
      setErrors(err?.errors || {});
      setFormError(err?.message || 'Could not save the category. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await removeCategory(deleteTarget.id);
      showToast(res?.message || 'Category deleted successfully.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err?.message || 'Could not delete the category.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const loading = categoriesLoading && categories.length === 0;
  const previewColor = form.color || '#0e9f6e';

  return (
    <div className="page-stack">
      <section className="card card--pad list-head">
        <div className="list-head__stats">
          <div>
            <p className="list-head__label">Total categories</p>
            <p className="list-head__value">{categories.length}</p>
            <p className="list-head__sub">
              Across {totalExpenses} categorised expense{totalExpenses === 1 ? '' : 's'}
            </p>
          </div>
          <div className="list-head__divider" aria-hidden="true" />
          <div className="list-head__mini">
            <p className="list-head__label">Tracked spend</p>
            <p className="list-head__mini-value">{formatCurrency(totalSpent, currency)}</p>
            <p className="list-head__sub list-head__sub--muted">All time, by category</p>
          </div>
        </div>
        <div className="list-head__actions">
          <Button icon={Plus} onClick={openAdd}>
            New category
          </Button>
        </div>
      </section>

      {loading ? (
        <div className="category-grid">
          {Array.from({ length: 6 }).map((_, index) => (
            <div className="card card--pad category-card" key={index}>
              <Skeleton width={48} height={48} radius={14} />
              <Skeleton width="55%" height={16} />
              <Skeleton width="38%" height={22} />
              <Skeleton width="100%" height={8} radius={6} />
            </div>
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="card card--pad">
          <EmptyState
            icon={Tags}
            title="No categories yet"
            description="Create categories like Food, Travel or Education to organise your spending."
            action={
              <Button icon={Plus} onClick={openAdd}>
                Create your first category
              </Button>
            }
          />
        </div>
      ) : (
        <div className="category-grid">
          {categories.map((category) => {
            const share = totalSpent > 0 ? Math.round((category.totalSpent / totalSpent) * 1000) / 10 : 0;
            return (
              <article className="card card--pad category-card" key={category.id}>
                <div className="category-card__top">
                  <span
                    className="category-card__icon"
                    style={{ background: hexToRgba(category.color, 0.15), color: category.color }}
                  >
                    <CategoryIcon name={category.icon} size={22} />
                  </span>
                  <div className="category-card__actions">
                    <button
                      type="button"
                      className="icon-btn icon-btn--sm"
                      onClick={() => openEdit(category)}
                      aria-label={`Edit ${category.name}`}
                      title="Edit category"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--sm icon-btn--danger"
                      onClick={() => setDeleteTarget(category)}
                      aria-label={`Delete ${category.name}`}
                      title="Delete category"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="category-card__body">
                  <h3 className="category-card__name">{category.name}</h3>
                  <p className="category-card__amount">{formatCurrency(category.totalSpent || 0, currency)}</p>
                  <p className="category-card__meta">
                    {category.expenseCount || 0} expense{category.expenseCount === 1 ? '' : 's'}
                    <span className="dot-sep" aria-hidden="true" />
                    {share}% of spending
                  </p>
                </div>

                <div className="progress">
                  <span
                    className="progress__bar"
                    style={{ width: `${Math.max(share > 0 ? 3 : 0, Math.min(100, share))}%`, background: category.color }}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? 'Edit category' : 'New category'}
        subtitle={editing ? 'Update the name, icon or colour.' : 'Give it a name, pick an icon and a colour.'}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="category-form" loading={saving}>
              {editing ? 'Save changes' : 'Create category'}
            </Button>
          </>
        }
      >
        <form id="category-form" className="category-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="inline-alert inline-alert--error" role="alert">
              {formError}
            </div>
          )}

          <div
            className="category-preview"
            style={{ background: hexToRgba(previewColor, 0.1), borderColor: hexToRgba(previewColor, 0.35) }}
          >
            <span
              className="category-preview__icon"
              style={{ background: previewColor, color: readableTextColor(previewColor) }}
            >
              <CategoryIcon name={form.icon} size={22} />
            </span>
            <div>
              <p className="category-preview__eyebrow">Preview</p>
              <p className="category-preview__name">{form.name.trim() || 'Category name'}</p>
            </div>
          </div>

          <Input
            label="Category name"
            id="category-name"
            placeholder="e.g. Groceries, Travel, Education..."
            value={form.name}
            onChange={(event) => {
              setForm((prev) => ({ ...prev, name: event.target.value }));
              setErrors((prev) => ({ ...prev, name: undefined }));
              setFormError('');
            }}
            error={errors.name}
            maxLength={40}
            autoFocus
            required
          />

          <div className="field">
            <span className="field__label">Colour</span>
            <div className="color-picker" role="group" aria-label="Category colour">
              {CATEGORY_COLORS.map((color) => {
                const active = form.color === color;
                return (
                  <button
                    key={color}
                    type="button"
                    className={`color-swatch${active ? ' color-swatch--active' : ''}`}
                    style={{ background: color }}
                    onClick={() => setForm((prev) => ({ ...prev, color }))}
                    aria-label={`Select colour ${color}`}
                    aria-pressed={active}
                  >
                    {active && (
                      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                        <path
                          d="M5 12.5l4.2 4.2L19 7"
                          fill="none"
                          stroke={readableTextColor(color)}
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field">
            <span className="field__label">Icon</span>
            <div className="icon-picker" role="group" aria-label="Category icon">
              {CATEGORY_ICONS.map((iconName) => {
                const active = form.icon === iconName;
                return (
                  <button
                    key={iconName}
                    type="button"
                    className={`icon-option${active ? ' icon-option--active' : ''}`}
                    style={
                      active
                        ? { background: hexToRgba(previewColor, 0.16), color: previewColor, borderColor: previewColor }
                        : undefined
                    }
                    onClick={() => setForm((prev) => ({ ...prev, icon: iconName }))}
                    aria-label={`Select icon ${iconName}`}
                    aria-pressed={active}
                    title={iconName}
                  >
                    <CategoryIcon name={iconName} size={18} />
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        title={`Delete "${deleteTarget?.name || ''}"?`}
        confirmLabel="Delete category"
        loading={deleting}
        description={
          deleteTarget ? (
            <>
              <p>
                {deleteTarget.expenseCount > 0
                  ? `${deleteTarget.expenseCount} expense${deleteTarget.expenseCount === 1 ? '' : 's'} in this category will be moved to Uncategorized. Your expenses are not deleted.`
                  : 'This category has no expenses and will be removed permanently.'}
              </p>
              <p className="confirm-dialog__note">This action cannot be undone.</p>
            </>
          ) : null
        }
      />
    </div>
  );
}
