import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lock, Mail, UserRound } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function scorePassword(password) {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score += 1;
  if (password.length >= 12 || /[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.max(1, score);
}

const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Strong'];

export default function Register() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => scorePassword(form.password), [form.password]);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFormError('');
  };

  const validate = () => {
    const next = {};
    const name = form.name.trim();
    const email = form.email.trim();
    if (!name) next.name = 'Full name is required.';
    else if (name.length < 2) next.name = 'Name must be at least 2 characters.';
    if (!email) next.email = 'Email is required.';
    else if (!EMAIL_PATTERN.test(email)) next.email = 'Enter a valid email address.';
    if (!form.password) next.password = 'Password is required.';
    else if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      next.password = 'Use at least 8 characters with a letter and a number.';
    }
    if (!form.confirmPassword) next.confirmPassword = 'Please confirm your password.';
    else if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      showToast('Account created! Welcome to Walora.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.message || 'Unable to create your account right now. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-head">
        <h2 className="auth-title">Create your account</h2>
        <p className="auth-subtitle">Start tracking your expenses in less than a minute.</p>
      </div>

      {formError && (
        <div className="inline-alert inline-alert--error" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <Input
          label="Full name"
          id="register-name"
          type="text"
          placeholder="e.g. Gautam Sharma"
          icon={UserRound}
          value={form.name}
          onChange={handleChange('name')}
          error={errors.name}
          autoComplete="name"
          maxLength={80}
          autoFocus
          required
        />
        <Input
          label="Email address"
          id="register-email"
          type="email"
          placeholder="you@example.com"
          icon={Mail}
          value={form.email}
          onChange={handleChange('email')}
          error={errors.email}
          autoComplete="email"
          required
        />
        <div>
          <Input
            label="Password"
            id="register-password"
            type="password"
            placeholder="Create a strong password"
            icon={Lock}
            value={form.password}
            onChange={handleChange('password')}
            error={errors.password}
            hint="At least 8 characters, including a letter and a number."
            autoComplete="new-password"
            required
          />
          {form.password && (
            <div className={`strength strength--${strength}`} aria-live="polite">
              <div className="strength__bars" aria-hidden="true">
                {[1, 2, 3].map((level) => (
                  <span key={level} className={level <= strength ? 'is-filled' : ''} />
                ))}
              </div>
              <span className="strength__label">
                {strength === 3 ? 'Strong password' : `${STRENGTH_LABELS[strength]} password`}
              </span>
            </div>
          )}
        </div>
        <Input
          label="Confirm password"
          id="register-confirm"
          type="password"
          placeholder="Re-enter your password"
          icon={Lock}
          value={form.confirmPassword}
          onChange={handleChange('confirmPassword')}
          error={errors.confirmPassword}
          autoComplete="new-password"
          required
        />
        <Button type="submit" size="lg" fullWidth loading={submitting} iconRight={ArrowRight}>
          Create account
        </Button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
