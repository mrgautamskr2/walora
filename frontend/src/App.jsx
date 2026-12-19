import { BrowserRouter } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { ExpenseProvider } from './context/ExpenseContext';
import Toast from './components/common/Toast';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          <ExpenseProvider>
            <AppRoutes />
            <Toast />
          </ExpenseProvider>
        </AuthProvider>
      </BrowserRouter>
    </ToastProvider>
  );
}
