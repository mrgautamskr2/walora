import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lock, Mail, Sparkles } from 'lucide-react';
import AuthLayout from '../../components/layout/AuthLayout';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';

const DEMO = { email: 'demo@walora.app', password: 'Demo@1234' };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/dashboard';

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    const email = form.email.trim();
    if (!email) next.email = 'Email is required.';
    else if (!EMAIL_PATTERN.test(email)) next.email = 'Enter a valid email address.';
    if (!form.password) next.password = 'Password is required.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const res = await login({ email, password: form.password });
      showToast(`Welcome back, ${res.data.user.name.split(' ')[0]}!`, 'success');
      navigate(from, { replace: true });
    } catch (err) {
      setErrors(err.errors || {});
      setFormError(err.message || 'Unable to sign in right now. Please try again.');
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setForm(DEMO);
    setErrors({});
    setFormError('');
  };

  return (
    <AuthLayout>
      <div className="auth-head">
        <h2 className="auth-title">Welcome back</h2>
        <p className="auth-subtitle">Sign in to continue tracking your expenses.</p>
      </div>

      {formError && (
        <div className="inline-alert inline-alert--error" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <Input
          label="Email address"
          id="login-email"
          type="email"
          placeholder="you@example.com"
          icon={Mail}
          value={form.email}
          onChange={handleChange('email')}
          error={errors.email}
          autoComplete="email"
          autoFocus
          required
        />
        <Input
          label="Password"
          id="login-password"
          type="password"
          placeholder="Enter your password"
          icon={Lock}
          value={form.password}
          onChange={handleChange('password')}
          error={errors.password}
          autoComplete="current-password"
          required
          labelAction={
            <Link to="/forgot-password" className="field__link">
              Forgot password?
            </Link>
          }
        />
        <Button type="submit" size="lg" fullWidth loading={submitting} iconRight={ArrowRight}>
          Sign in
        </Button>
      </form>

      <div className="auth-demo">
        <p className="auth-demo__text">
          <Sparkles size={15} aria-hidden="true" />
          Just exploring? Try the demo account.
        </p>
        <button type="button" className="btn btn--soft btn--sm" onClick={fillDemo}>
          Use demo credentials
        </button>
        <code className="auth-demo__code">demo@walora.app · Demo@1234</code>
      </div>

      <p className="auth-switch">
        New to Walora? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
