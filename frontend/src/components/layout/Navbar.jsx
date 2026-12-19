import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Moon, Plus, Settings, Sun, UserRound } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { getInitials } from '../../utils/user';
import { getTheme, toggleTheme } from '../../utils/theme';

function getPageMeta(pathname) {
  if (pathname === '/dashboard') {
    return { title: 'Dashboard', subtitle: 'Your money at a glance' };
  }
  if (pathname === '/expenses') {
    return { title: 'All Expenses', subtitle: 'Search, filter and manage every transaction' };
  }
  if (pathname === '/expenses/new') {
    return { title: 'Add Expense', subtitle: 'Record a new transaction in seconds' };
  }
  if (/^\/expenses\/[^/]+\/edit$/.test(pathname)) {
    return { title: 'Edit Expense', subtitle: 'Update the transaction details' };
  }
  if (pathname === '/categories') {
    return { title: 'Categories', subtitle: 'Organise your spending your way' };
  }
  if (pathname === '/reports/monthly') {
    return { title: 'Monthly Report', subtitle: 'A complete breakdown of any month' };
  }
  if (pathname === '/analytics') {
    return { title: 'Analytics', subtitle: 'Patterns, insights and spending habits' };
  }
  if (pathname === '/history') {
    return { title: 'Expense History', subtitle: 'A day-by-day timeline of your spending' };
  }
  if (pathname === '/profile') {
    return { title: 'Profile', subtitle: 'Manage your personal information and password' };
  }
  if (pathname === '/settings') {
    return { title: 'Settings', subtitle: 'Preferences, budget and data controls' };
  }
  return { title: 'Walora', subtitle: 'Personal expense tracker' };
}

export default function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(() => getTheme());
  const menuRef = useRef(null);

  const meta = getPageMeta(location.pathname);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handlePointer = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const handleThemeToggle = () => {
    setTheme(toggleTheme());
  };

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    showToast('You have been signed out. See you soon!', 'info');
    navigate('/login', { replace: true });
  };

  return (
    <header className="navbar">
      <div className="navbar__left">
        <button type="button" className="icon-btn navbar__menu" onClick={onMenuClick} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <div className="navbar__titles">
          <h1 className="navbar__title">{meta.title}</h1>
          <p className="navbar__subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="navbar__right">
        <Link to="/expenses/new" className="btn btn--primary btn--sm navbar__add">
          <Plus size={16} aria-hidden="true" />
          <span className="navbar__add-label">Add Expense</span>
        </Link>

        <button
          type="button"
          className="icon-btn navbar__theme"
          onClick={handleThemeToggle}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="user-menu" ref={menuRef}>
          <button
            type="button"
            className="user-menu__trigger"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <span className="avatar avatar--sm">{getInitials(user?.name)}</span>
            <span className="user-menu__name">{user?.name}</span>
            <ChevronDown size={15} className={`user-menu__chevron${menuOpen ? ' is-open' : ''}`} />
          </button>

          {menuOpen && (
            <div className="user-menu__dropdown" role="menu">
              <div className="user-menu__header">
                <span className="avatar">{getInitials(user?.name)}</span>
                <div className="user-menu__identity">
                  <p className="user-menu__fullname">{user?.name}</p>
                  <p className="user-menu__email">{user?.email}</p>
                </div>
              </div>
              <div className="user-menu__divider" />
              <Link to="/profile" className="user-menu__item" role="menuitem" onClick={() => setMenuOpen(false)}>
                <UserRound size={16} /> Profile
              </Link>
              <Link to="/settings" className="user-menu__item" role="menuitem" onClick={() => setMenuOpen(false)}>
                <Settings size={16} /> Settings
              </Link>
              <div className="user-menu__divider" />
              <button type="button" className="user-menu__item user-menu__item--danger" role="menuitem" onClick={handleLogout}>
                <LogOut size={16} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
