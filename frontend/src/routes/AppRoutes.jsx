import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import DashboardLayout from '../components/layout/DashboardLayout';
import { PageLoader } from '../components/common/Loader';

import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';
import Dashboard from '../pages/Dashboard';
import AddExpense from '../pages/AddExpense';
import AllExpenses from '../pages/AllExpenses';
import ExpenseHistory from '../pages/ExpenseHistory';
import Categories from '../pages/Categories';
import MonthlyReport from '../pages/MonthlyReport';
import Analytics from '../pages/Analytics';
import Profile from '../pages/Profile';
import Settings from '../pages/Settings';

function FullPageLoader() {
  return (
    <div className="route-loader">
      <PageLoader label="Preparing your dashboard..." />
    </div>
  );
}

/** Only signed-in users may open these routes. */
function ProtectedRoute() {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <FullPageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

/** Signed-in users are redirected away from the auth screens. */
function GuestRoute() {
  const { isAuthenticated, initializing } = useAuth();

  if (initializing) return <FullPageLoader />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

function NotFound() {
  return (
    <div className="not-found">
      <div className="card card--pad not-found__card">
        <span className="not-found__code">404</span>
        <h1 className="not-found__title">This page took a wrong turn.</h1>
        <p className="not-found__text">
          The page you are looking for does not exist or has been moved. Head back to your
          dashboard and keep tracking those expenses.
        </p>
        <a href="/dashboard" className="btn btn--primary">
          Back to dashboard
        </a>
      </div>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public auth routes */}
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      {/* Protected app routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/expenses" element={<AllExpenses />} />
          <Route path="/expenses/new" element={<AddExpense />} />
          <Route path="/expenses/:id/edit" element={<AddExpense />} />
          <Route path="/history" element={<ExpenseHistory />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/reports/monthly" element={<MonthlyReport />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
