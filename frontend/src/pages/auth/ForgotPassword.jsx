import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, KeyRound, Lock, Mail } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import authService from '../../services/authService';
import { useToast } from '../../context/ToastContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [step, setStep] = useState('email'); // email -> reset -> done
  const [email, setEmail] = useState('');
  const [resetInfo, setResetInfo] = useState(null);
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestCode = async (event) => {
    event.preventDefault();
    const next = {};
    if (!email.trim()) next.email = 'Email is required.';
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Enter a valid email address.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    setFormError('');
    try {
      const res = await authService.forgotPassword(email.trim());
      setResetInfo(res.data);
      setStep('reset');
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.message || 'Unable to generate a reset code right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (event) => {
    event.preventDefault();
    const next = {};
    if (!form.password) next.password = 'New password is required.';
    else if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      next.password = 'Use at least 8 characters with a letter and a number.';
    }
    if (!form.confirmPassword) next.confirmPassword = 'Please confirm your new password.';
    else if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    setFormError('');
    try {
      await authService.resetPassword(resetInfo.resetToken, form.password);
      showToast('Password reset successfully. You can sign in now.', 'success');
      setStep('done');
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.message || 'Unable to reset your password right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const changeField = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFormError('');
  };

  return (
    <AuthLayout>
      {step === 'email' && (
        <>
          <div className="auth-head">
            <span className="auth-step-icon">
              <KeyRound size={22} aria-hidden="true" />
            </span>
            <h2 className="auth-title">Forgot your password?</h2>
            <p className="auth-subtitle">
              Enter the email linked to your Walora account and we&apos;ll generate a reset code
              for you.
            </p>
          </div>

          {formError && (
            <div className="inline-alert inline-alert--error" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleRequestCode} noValidate>
            <Input
              label="Email address"
              id="forgot-email"
              type="email"
              placeholder="you@example.com"
              icon={Mail}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setErrors((prev) => ({ ...prev, email: undefined }));
                setFormError('');
              }}
              error={errors.email}
              autoComplete="email"
              autoFocus
              required
            />
            <Button type="submit" size="lg" fullWidth loading={submitting} iconRight={ArrowRight}>
              Generate reset code
            </Button>
          </form>

          <p className="auth-switch">
            Remembered it? <Link to="/login">Back to sign in</Link>
          </p>
        </>
      )}

      {step === 'reset' && resetInfo && (
        <>
          <div className="auth-head">
            <span className="auth-step-icon">
              <Lock size={22} aria-hidden="true" />
            </span>
            <h2 className="auth-title">Set a new password</h2>
            <p className="auth-subtitle">
              Reset code generated for <strong>{resetInfo.email}</strong>. It expires in{' '}
              {resetInfo.expiresInMinutes} minutes.
            </p>
          </div>

          <div className="reset-note">
            <p className="reset-note__label">Your reset code</p>
            <code className="reset-note__code">{resetInfo.resetToken}</code>
            <p className="reset-note__hint">{resetInfo.note}</p>
          </div>

          {formError && (
            <div className="inline-alert inline-alert--error" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleReset} noValidate>
            <Input
              label="New password"
              id="reset-password"
              type="password"
              placeholder="At least 8 characters"
              icon={Lock}
              value={form.password}
              onChange={changeField('password')}
              error={errors.password}
              hint="Include a letter and a number."
              autoComplete="new-password"
              autoFocus
              required
            />
            <Input
              label="Confirm new password"
              id="reset-confirm"
              type="password"
              placeholder="Re-enter your new password"
              icon={Lock}
              value={form.confirmPassword}
              onChange={changeField('confirmPassword')}
              error={errors.confirmPassword}
              autoComplete="new-password"
              required
            />
            <Button type="submit" size="lg" fullWidth loading={submitting} iconRight={ArrowRight}>
              Reset password
            </Button>
          </form>

          <p className="auth-switch">
            <Link to="/login">Back to sign in</Link>
          </p>
        </>
      )}

      {step === 'done' && (
        <div className="auth-done">
          <span className="auth-done__icon">
            <CheckCircle2 size={34} aria-hidden="true" />
          </span>
          <h2 className="auth-title">Password reset!</h2>
          <p className="auth-subtitle">
            Your password has been updated successfully. Sign in with your new password to
            continue.
          </p>
          <Button size="lg" fullWidth iconRight={ArrowRight} onClick={() => navigate('/login')}>
            Back to sign in
          </Button>
        </div>
      )}

      {step !== 'done' && (
        <p className="auth-back">
          <Link to="/login" className="card__link">
            <ArrowLeft size={14} aria-hidden="true" /> Back to sign in
          </Link>
        </p>
      )}
    </AuthLayout>
  );
}
