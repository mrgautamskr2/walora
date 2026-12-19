# Walora — Personal Expense Tracker

Walora is a full-stack, cloud-ready personal expense tracker: log daily expenses in
seconds, understand where your money goes with charts and reports, set a monthly budget,
and manage your own categories. It uses **email + password login**, a **React + Vite**
frontend and an **Express + PostgreSQL (Supabase)** backend, with a zero-config SQLite
fallback for local development.

---

## Features

- **Accounts & security** — email/password registration, login, JWT-protected APIs,
  bcrypt password hashing, change password, and a password-reset flow.
- **Expenses** — add, edit, delete and clear expenses with amount, date, category,
  description (optional) and payment method (`Cash`, `UPI`, `Credit Card`,
  `Debit Card`, `Net Banking`, `Wallet`, `Other`).
- **Dashboard** — total expense, today's expense, monthly expense, monthly budget
  progress, spending trend, monthly bars, category breakdown, recent transactions and
  "at a glance" stats.
- **Search, filters & sorting** — search by description/category/payment method,
  filter by category, payment method, date range and quick period chips
  (today, 7 days, this month, last month, all time), sort and paginate.
- **Categories** — 10 starter categories per account; create, edit (icon + colour) and
  delete categories. Deleting a category keeps its expenses as *Uncategorized*.
- **Monthly report** — month navigation, comparison with the previous month, budget
  health, daily bar chart, category split, payment methods, category breakdown and
  top expenses.
- **Analytics** — smart insights, all-time totals, 12-month bars, weekday pattern,
  daily spending trend (30/90/365 days), category and payment-method breakdowns.
- **Expense history** — day-by-day timeline grouped by date, per-month or all-time.
- **Profile & settings** — update name/email, change password, currency, monthly
  budget, light/dark theme, CSV export and delete-all-expenses.
- **Responsive UI** — custom design system with light/dark themes, off-canvas sidebar
  on tablets/phones, and accessible focus states.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 6, React Router 6, Axios, Recharts, lucide-react |
| Styling | Custom CSS (design tokens, light/dark themes, responsive breakpoints) |
| Backend | Node.js (≥ 22.5), Express 5, JWT (`jsonwebtoken`), bcryptjs |
| Database | **Supabase PostgreSQL** (`pg`) · SQLite fallback (`node:sqlite`) |
| Fonts | Plus Jakarta Sans |

---

## Project structure

```
Walora/
├── backend/
│   ├── src/
│   │   ├── config/database.js        # Supabase Postgres + SQLite fallback layer
│   │   ├── controllers/              # auth, expense, category, report
│   │   ├── middleware/               # auth guard, validation, errors
│   │   ├── models/                   # User, Category, Expense
│   │   ├── routes/                   # /api/auth, /api/expenses, /api/categories, /api/reports
│   │   ├── services/                 # expense + report business logic
│   │   ├── scripts/                  # initDb.js, seed.js
│   │   ├── utils/                    # constants, dates, numbers, token, apiResponse
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/logo.png
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── charts/               # ExpensePieChart, MonthlyBarChart, SpendingTrend
│   │   │   ├── common/               # Button, Input, Modal, Loader, Toast, ConfirmDialog...
│   │   │   ├── dashboard/            # TotalExpense, TodayExpense, MonthlyExpense, BudgetCard...
│   │   │   ├── expense/              # ExpenseForm, ExpenseCard, ExpenseList, ExpenseFilter
│   │   │   └── layout/               # Sidebar, Navbar, DashboardLayout, AuthLayout
│   │   ├── context/                  # AuthContext, ExpenseContext, ToastContext
│   │   ├── hooks/                    # useAuth, useExpenses, useDebouncedValue
│   │   ├── pages/
│   │   │   ├── auth/                 # Login, Register, ForgotPassword
│   │   │   ├── Dashboard.jsx
│   │   │   ├── AddExpense.jsx        # add + edit
│   │   │   ├── AllExpenses.jsx
│   │   │   ├── ExpenseHistory.jsx
│   │   │   ├── Categories.jsx
│   │   │   ├── MonthlyReport.jsx
│   │   │   ├── Analytics.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── Settings.jsx
│   │   ├── routes/AppRoutes.jsx
│   │   ├── services/                 # api, authService, expenseService, reportService
│   │   ├── styles/                   # global.css, responsive.css
│   │   ├── utils/                    # formatters, calculations, constants, theme, export CSV...
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── docs/
│   ├── API_DOCUMENTATION.md
│   └── DATABASE_SCHEMA.md
├── .gitignore
└── README.md
```

---

## Quick start

### Prerequisites

- Node.js **22.5 or newer** (uses the built-in `node:sqlite` fallback; tested on Node 22.23)
- npm 10+
- Optional: a free [Supabase](https://supabase.com) project for the cloud PostgreSQL database

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm start
```

The API starts at `http://localhost:5000`. Tables are created automatically on start.
Verify with `GET http://localhost:5000/api/health`.

Without any database configuration the backend runs on SQLite at
`backend/data/walora.sqlite`. To use Supabase, set `DATABASE_URL` (and `DB_CLIENT=postgres`)
in `backend/.env` — see [Connect Supabase](#2-connect-supabase-postgresql) below.

Optional demo data (creates `demo@walora.app` with ~100 expenses across recent months):

```bash
npm run seed
```

### 2. Connect Supabase (PostgreSQL)

1. Sign in to Supabase and create a free project. Pick the region closest to your
   users (for example **South Asia (Mumbai) `ap-south-1`**) — the "Auto" option can
   pick a far-away region and make every query slow.
2. Open the project and click **Connect** (top bar) to copy a connection string:
   - **Direct connection** — `postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres`.
     Fastest, but it resolves to IPv6 only. Works if your network/server supports IPv6
     (this project was verified with it).
   - **Session pooler** — `postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres`.
     Use this on IPv4-only networks. The pooler host name can be `aws-0-…` **or**
     `aws-1-…` depending on the project — always copy the exact host shown in the
     Connect dialog.
3. URL-encode any special characters in the password (for example `@` → `%40`) and
   put the string in `backend/.env`:

   ```env
   DB_CLIENT=postgres
   DATABASE_URL=postgresql://postgres:<url-encoded-password>@db.<project-ref>.supabase.co:5432/postgres
   ```

   Alternatively set individual fields: `SUPABASE_DB_HOST`, `SUPABASE_DB_PORT`,
   `SUPABASE_DB_USER`, `SUPABASE_DB_PASSWORD`, `SUPABASE_DB_NAME`.
4. Restart the backend (`npm start`). Tables (`users`, `categories`, `expenses`,
   `password_resets`) and indexes are created automatically. `GET /api/health` should
   now report `"database": "postgres"`. If the project was just created, wait until its
   status in the Supabase dashboard says **Healthy** before starting the backend.
5. Optional: run `npm run seed` to create the demo account in Supabase.

More details and the full SQL schema are in [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md).

### 3. Frontend

Open a second terminal:

```bash
cd frontend
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

The frontend `.env` only contains `VITE_API_URL=/api` (the default), so copying it is
optional for local development.

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000`.

For production builds:

```bash
npm run build
npm run preview
```

Set `VITE_API_URL` if the frontend should call an API on another origin, e.g.
`VITE_API_URL=https://your-api.example.com/api`.

---

## Demo login

If you ran `npm run seed`:

| Email | Password |
| --- | --- |
| `demo@walora.app` | `Demo@1234` |

The seeded account includes today's examples — **Groceries ₹100**, **Travel ₹120**
and **Education ₹150** — plus months of realistic history. The login page also has a
**Use demo credentials** button. You can also register a fresh account; every new
account starts with the 10 default categories and empty dashboard.

---

## Environment variables (`backend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | API server port |
| `CLIENT_URL` | `http://localhost:5173` | Comma-separated allowed CORS origins (use `*` to allow all) |
| `NODE_ENV` | `development` | `development` / `production` / `test`. In production the server refuses to start with the fallback JWT secret |
| `QUIET_LOGS` | `false` | Set `true` to disable per-request API logs |
| `JWT_SECRET` | — (required) | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `DB_CLIENT` | auto | `postgres` or `sqlite`. Empty = auto-detect: Postgres when `DATABASE_URL` / `SUPABASE_DB_URL` / `POSTGRES_URL` / `SUPABASE_DB_HOST` / `PGHOST` is set, otherwise SQLite |
| `DATABASE_URL` | — | Supabase/Postgres connection string (recommended) |
| `SUPABASE_DB_URL` | — | Alias for `DATABASE_URL` |
| `SUPABASE_DB_HOST` / `PORT` / `USER` / `PASSWORD` / `NAME` | — | Alternative individual connection fields (also `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`) |
| `DB_SSL` | auto | `false` disables SSL; `true` forces it. Remote hosts use SSL automatically |
| `DB_POOL_MAX` | `10` | PostgreSQL pool size |
| `SQLITE_PATH` | `./data/walora.sqlite` | SQLite file path when using the fallback |

Frontend (optional, `frontend/.env`):

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | Base URL for API calls; in dev `/api` is proxied to `http://localhost:5000` |

---

## Available scripts

### Backend (`backend/`)

| Script | What it does |
| --- | --- |
| `npm start` | Start API server (auto-creates tables) |
| `npm run dev` | Start with Node `--watch` |
| `npm run db:init` | Create tables/indexes without starting the server |
| `npm run seed` | Recreate the demo account with ~3 months of sample expenses |

### Frontend (`frontend/`)

| Script | What it does |
| --- | --- |
| `npm run dev` | Start Vite dev server at `http://localhost:5173` |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build locally |

---

## Deployment

The repository is a monorepo with two Vercel projects:

| Project | Root Directory | Live URL |
| --- | --- | --- |
| Frontend (`walora`) | `frontend` | https://walora-rho.vercel.app |
| Backend API (`walora-api`) | `backend` | https://walora-api.vercel.app/api/health |

Database: **Supabase PostgreSQL** (project `walora-india`, region `ap-south-1` / Mumbai).

### Frontend on Vercel

1. Import this repository in Vercel and set **Root Directory** to `frontend`
   (Framework preset: **Vite**; Build Command `npm run build`; Output Directory `dist`).
2. Add an environment variable **`VITE_API_URL`** pointing to the deployed backend's API
   base, e.g. `https://walora-api.vercel.app/api`.
3. Deploy. `frontend/vercel.json` already rewrites every route to `index.html`, so
   client-side routes such as `/dashboard` and `/expenses/new` work on refresh.

> Without `VITE_API_URL` the app calls `/api` on the same Vercel domain, which only works
> if you also proxy `/api` to the backend. Set `VITE_API_URL` for a separate backend.

### Backend on Vercel (serverless)

`backend/api/index.js` exports a serverless handler that lazily initialises the database
and forwards every request to the Express app; `backend/vercel.json` rewrites all paths
to `/api` and pins the function region to Mumbai (`bom1`).

1. Import the same repository as a second Vercel project with **Root Directory** `backend`
   (Framework preset: **Express** / Other).
2. Environment variables:
   - `CLIENT_URL` — exact frontend origin, e.g. `https://walora-rho.vercel.app`
     (comma-separated for multiple origins; `*` allows all)
   - `JWT_SECRET`, `JWT_EXPIRES_IN=7d`
   - `NODE_ENV=production`
   - `DB_CLIENT=postgres`, `DB_SSL=true`, `DB_POOL_MAX=3`
   - `DATABASE_URL` — Supabase **Transaction pooler** (port `6543`) or **Session pooler**
     (port `5432`) URI, e.g.
     `postgresql://postgres.<project-ref>:<password>@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`.
     Serverless functions are IPv4-only, so do not use the direct `db.<ref>.supabase.co`
     host here.
3. After changing environment variables, redeploy from the Vercel dashboard.

### Backend on any Node host (Render / Railway / Fly.io)

- Root Directory: `backend`, Build Command: `npm install`, Start Command: `npm start`
- Node.js ≥ 22.5 (needed only for the SQLite fallback; PostgreSQL works on older Node too)
- Same environment variables as above; `PORT` is provided by the host automatically.
- Tables are created automatically on first start, so no migration step is required.
- On hosts without IPv6, use the Supabase **Session pooler** connection string.

---

## API overview

Full request/response details are in [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md).

| Area | Endpoints |
| --- | --- |
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` |
| Expenses | `GET/POST/DELETE /api/expenses`, `GET/PUT/DELETE /api/expenses/:id` |
| Categories | `GET/POST /api/categories`, `PUT/DELETE /api/categories/:id` |
| Reports | `GET /api/reports/summary`, `/categories`, `/monthly`, `/trend`, `/monthly-report`, `/analytics` |

All responses use the envelope `{ success, message?, data }` (errors:
`{ success: false, message, errors? }`). Protected routes require
`Authorization: Bearer <token>`.

---

## Password reset note

This project does **not** integrate an email provider. When the user requests a
password reset, the API generates a 15-minute single-use code and returns it in the
response; the forgot-password screen displays it with a clear note, then lets the user
set a new password. Only the SHA-256 hash of the code is stored in `password_resets`.
To go to production, plug in an email service (for example Supabase Auth emails,
Resend or Nodemailer) and remove the code from the API response.

---

## Data & privacy notes

- Every expense and category query is scoped to the authenticated `user_id`.
- Passwords are stored only as bcrypt hashes; reset codes only as SHA-256 hashes.
- `.env` files and the local SQLite database are git-ignored.
- When exposing Supabase tables through Supabase's REST API, enable Row Level Security
  (Walora itself connects via the direct Postgres connection string and enforces
  ownership in the API layer).

---

## Documentation

- [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) — ER diagram, tables, Supabase SQL, SQLite notes
- [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) — every endpoint with request/response examples
