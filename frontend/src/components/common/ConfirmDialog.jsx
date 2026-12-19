import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  loading = false,
  tone = 'danger',
  icon: Icon = AlertTriangle,
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className={`confirm-dialog confirm-dialog--${tone}`}>
        <span className="confirm-dialog__icon">
          <Icon size={22} aria-hidden="true" />
        </span>
        <div className="confirm-dialog__text">
          {typeof description === 'string' ? <p>{description}</p> : description}
        </div>
      </div>
    </Modal>
  );
}
