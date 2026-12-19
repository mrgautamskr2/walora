import { NavLink, Link } from 'react-router-dom';
import {
  BarChart3, History, LayoutDashboard, Lightbulb, PieChart, PlusCircle, ReceiptText,
  Settings, Tags, UserRound, X,
} from 'lucide-react';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    title: 'Expenses',
    items: [
      { to: '/expenses', label: 'All Expenses', icon: ReceiptText, end: true },
      { to: '/expenses/new', label: 'Add Expense', icon: PlusCircle },
      { to: '/history', label: 'History', icon: History },
    ],
  },
  {
    title: 'Insights',
    items: [
      { to: '/categories', label: 'Categories', icon: Tags },
      { to: '/reports/monthly', label: 'Monthly Report', icon: PieChart },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    title: 'Account',
    items: [
      { to: '/profile', label: 'Profile', icon: UserRound },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      <aside className={`sidebar${open ? ' sidebar--open' : ''}`} aria-label="Main navigation">
        <div className="sidebar__brand">
          <Link to="/dashboard" className="brand" onClick={onClose}>
            <img src="/logo.png" alt="Walora logo" width="40" height="40" className="brand__logo" />
            <span className="brand__text">
              Walora
              <small>Expense Tracker</small>
            </span>
          </Link>
          <button type="button" className="icon-btn sidebar__close" onClick={onClose} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar__nav">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.title}>
              <p className="nav-group__title">{group.title}</p>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}
                  >
                    <Icon size={18} strokeWidth={2} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar__tip">
          <span className="sidebar__tip-icon">
            <Lightbulb size={16} aria-hidden="true" />
          </span>
          <p>
            <strong>Money tip</strong>
            Log expenses on the same day — small leaks add up fast.
          </p>
        </div>
      </aside>
      {open && <button type="button" className="sidebar-overlay" aria-label="Close menu" onClick={onClose} />}
    </>
  );
}
