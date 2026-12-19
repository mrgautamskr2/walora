import { Link } from 'react-router-dom';
import { BusFront, PieChart, ReceiptText, ShoppingBasket, Sparkles, Target, TrendingDown } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';

const FEATURES = [
  { icon: ReceiptText, title: 'Log expenses in seconds', text: 'Amount, category, payment method — done.' },
  { icon: PieChart, title: 'See where money goes', text: 'Category-wise charts and monthly reports.' },
  { icon: Target, title: 'Stay within your budget', text: 'Monthly budgets with live progress.' },
];

export default function AuthLayout({ children }) {
  return (
    <div className="auth-shell">
      <aside className="auth-brand">
        <Link to="/" className="auth-brand__logo">
          <img src="/logo.png" alt="" width="44" height="44" />
          <span>Walora</span>
        </Link>

        <div className="auth-brand__body">
          <span className="auth-brand__pill">
            <Sparkles size={14} aria-hidden="true" /> Personal finance, simplified
          </span>
          <h1 className="auth-brand__title">
            Every rupee,
            <br />
            accounted for.
          </h1>
          <p className="auth-brand__text">
            Track daily expenses, spot spending patterns and build better money habits — all from
            one beautifully simple dashboard.
          </p>

          <div className="auth-preview" aria-hidden="true">
            <div className="auth-preview__row">
              <span className="auth-preview__label">Spent this month</span>
              <span className="auth-preview__badge">
                <TrendingDown size={12} /> 28.6% less
              </span>
            </div>
            <p className="auth-preview__value">{formatCurrency(14182)}</p>
            <div className="auth-preview__bars">
              {[38, 62, 44, 78, 52, 92, 66].map((height, index) => (
                <span key={index} style={{ height: `${height}%` }} />
              ))}
            </div>
            <div className="auth-preview__chips">
              <span>
                <ShoppingBasket size={13} /> Groceries · ₹100
              </span>
              <span>
                <BusFront size={13} /> Travel · ₹120
              </span>
            </div>
          </div>

          <ul className="auth-features">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title}>
                  <span className="auth-features__icon">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{feature.title}</strong>
                    <p>{feature.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="auth-brand__foot">
          © {new Date().getFullYear()} Walora · Your data stays private to your account.
        </p>
      </aside>

      <main className="auth-panel">
        <div className="auth-card">{children}</div>
      </main>
    </div>
  );
}
