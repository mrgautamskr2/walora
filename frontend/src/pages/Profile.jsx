import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays, Check, KeyRound, Lock, Mail, Settings as SettingsIcon, ShieldCheck, UserRound, Wallet,
} from 'lucide-react';
import authService from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';
import { getInitials } from '../utils/user';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function passwordProblem(password) {
  if (!password) return 'New password is required.';
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Use at least 8 characters with a letter and a number.';
  }
  return '';
}

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency || 'INR';

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Keep the form in sync if the user object is refreshed (e.g. after saving)
  useEffect(() => {
    setProfile({ name: user?.name || '', email: user?.email || '' });
  }, [user?.name, user?.email]);

  const memberSince = user?.createdAt ? formatDate(user.createdAt, 'long') : '—';
  const initials = getInitials(user?.name);

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    const name = profile.name.trim();
    const email = profile.email.trim();
    if (!name) next.name = 'Full name is required.';
    else if (name.length < 2) next.name = 'Name must be at least 2 characters.';
    if (!email) next.email = 'Email is required.';
    else if (!EMAIL_PATTERN.test(email)) next.email = 'Enter a valid email address.';
    setProfileErrors(next);
    setProfileError('');
    if (Object.keys(next).length) return;

    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({ name, email });
      updateUser(res.data.user);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      setProfileErrors(err?.errors || {});
      setProfileError(err?.message || 'Could not update your profile. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!passwords.currentPassword) next.currentPassword = 'Current password is required.';
    const newProblem = passwordProblem(passwords.newPassword);
    if (newProblem) next.newPassword = newProblem;
    else if (passwords.newPassword === passwords.currentPassword) {
      next.newPassword = 'New password must be different from your current one.';
    }
    if (!passwords.confirmPassword) next.confirmPassword = 'Please confirm your new password.';
    else if (passwords.confirmPassword !== passwords.newPassword) next.confirmPassword = 'Passwords do not match.';
    setPasswordErrors(next);
    setPasswordError('');
    if (Object.keys(next).length) return;

    setSavingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      setPasswordErrors(err?.errors || {});
      setPasswordError(err?.message || 'Could not change your password. Please try again.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="profile-layout">
      {/* Summary card */}
      <aside className="profile-side">
        <section className="card profile-summary">
          <span className="profile-summary__orb profile-summary__orb--a" aria-hidden="true" />
          <span className="profile-summary__orb profile-summary__orb--b" aria-hidden="true" />
          <span className="avatar avatar--xl profile-summary__avatar">{initials}</span>
          <h2 className="profile-summary__name">{user?.name}</h2>
          <p className="profile-summary__email">{user?.email}</p>
          <span className="profile-summary__badge">
            <ShieldCheck size={14} aria-hidden="true" /> Walora member
          </span>

          <dl className="profile-facts">
            <div className="profile-facts__row">
              <dt>
                <CalendarDays size={15} aria-hidden="true" /> Member since
              </dt>
              <dd>{memberSince}</dd>
            </div>
            <div className="profile-facts__row">
              <dt>
                <Wallet size={15} aria-hidden="true" /> Display currency
              </dt>
              <dd>{currency}</dd>
            </div>
            <div className="profile-facts__row">
              <dt>
                <SettingsIcon size={15} aria-hidden="true" /> Monthly budget
              </dt>
              <dd>{formatCurrency(user?.monthlyBudget || 0, currency)}</dd>
            </div>
          </dl>

          <Link to="/settings" className="btn btn--soft btn--sm btn--block">
            <SettingsIcon size={15} aria-hidden="true" /> Manage preferences
          </Link>
        </section>
      </aside>

      {/* Forms */}
      <div className="profile-main">
        <section className="card card--pad">
          <header className="card__head">
            <div>
              <h2 className="card__title">Personal information</h2>
              <p className="card__sub">Update the name and email linked to your account.</p>
            </div>
          </header>

          {profileError && (
            <div className="inline-alert inline-alert--error" role="alert" style={{ marginBottom: 18 }}>
              {profileError}
            </div>
          )}

          <form className="settings-form" onSubmit={handleProfileSubmit} noValidate>
            <div className="form-grid-2">
              <Input
                label="Full name"
                id="profile-name"
                icon={UserRound}
                value={profile.name}
                onChange={(event) => {
                  setProfile((prev) => ({ ...prev, name: event.target.value }));
                  setProfileErrors((prev) => ({ ...prev, name: undefined }));
                  setProfileError('');
                }}
                error={profileErrors.name}
                maxLength={80}
                autoComplete="name"
                required
              />
              <Input
                label="Email address"
                id="profile-email"
                type="email"
                icon={Mail}
                value={profile.email}
                onChange={(event) => {
                  setProfile((prev) => ({ ...prev, email: event.target.value }));
                  setProfileErrors((prev) => ({ ...prev, email: undefined }));
                  setProfileError('');
                }}
                error={profileErrors.email}
                autoComplete="email"
                required
              />
            </div>
            <div className="settings-form__actions">
              <Button type="submit" icon={Check} loading={savingProfile}>
                Save changes
              </Button>
            </div>
          </form>
        </section>

        <section className="card card--pad">
          <header className="card__head">
            <div>
              <h2 className="card__title">Change password</h2>
              <p className="card__sub">Choose a strong password you do not use elsewhere.</p>
            </div>
            <span className="card__icon-badge">
              <KeyRound size={18} aria-hidden="true" />
            </span>
          </header>

          {passwordError && (
            <div className="inline-alert inline-alert--error" role="alert" style={{ marginBottom: 18 }}>
              {passwordError}
            </div>
          )}

          <form className="settings-form" onSubmit={handlePasswordSubmit} noValidate>
            <Input
              label="Current password"
              id="profile-current-password"
              type="password"
              icon={Lock}
              placeholder="Enter your current password"
              value={passwords.currentPassword}
              onChange={(event) => {
                setPasswords((prev) => ({ ...prev, currentPassword: event.target.value }));
                setPasswordErrors((prev) => ({ ...prev, currentPassword: undefined }));
                setPasswordError('');
              }}
              error={passwordErrors.currentPassword}
              autoComplete="current-password"
              required
            />
            <div className="form-grid-2">
              <Input
                label="New password"
                id="profile-new-password"
                type="password"
                icon={Lock}
                placeholder="At least 8 characters"
                value={passwords.newPassword}
                onChange={(event) => {
                  setPasswords((prev) => ({ ...prev, newPassword: event.target.value }));
                  setPasswordErrors((prev) => ({ ...prev, newPassword: undefined }));
                  setPasswordError('');
                }}
                error={passwordErrors.newPassword}
                hint="Include a letter and a number."
                autoComplete="new-password"
                required
              />
              <Input
                label="Confirm new password"
                id="profile-confirm-password"
                type="password"
                icon={Lock}
                placeholder="Re-enter your new password"
                value={passwords.confirmPassword}
                onChange={(event) => {
                  setPasswords((prev) => ({ ...prev, confirmPassword: event.target.value }));
                  setPasswordErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                  setPasswordError('');
                }}
                error={passwordErrors.confirmPassword}
                autoComplete="new-password"
                required
              />
            </div>
            <div className="settings-form__actions">
              <Button type="submit" variant="secondary" icon={KeyRound} loading={savingPassword}>
                Update password
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
