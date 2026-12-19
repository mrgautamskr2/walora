# Walora — Database Schema

Walora uses **PostgreSQL on Supabase** (cloud) as its SQL database. The same schema is
auto-created on first server start, and a local **SQLite** file is used as a zero-config
fallback when no Supabase connection string is configured.

The database layer lives in `backend/src/config/database.js`. Models/services write
portable SQL with `?` placeholders; for PostgreSQL these are converted to `$1, $2, ...`
automatically and `LIKE` becomes `ILIKE`.

---

## 1. Entity relationship diagram

```mermaid
erDiagram
    USERS ||--o{ CATEGORIES : "owns"
    USERS ||--o{ EXPENSES : "records"
    USERS ||--o{ PASSWORD_RESETS : "requests"
    CATEGORIES ||--o{ EXPENSES : "classifies (nullable)"

    USERS {
        serial id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar currency
        numeric monthly_budget
        timestamptz created_at
        timestamptz updated_at
    }

    CATEGORIES {
        serial id PK
        int user_id FK
        varchar name
        varchar icon
        varchar color
        timestamptz created_at
    }

    EXPENSES {
        serial id PK
        int user_id FK
        int category_id FK "nullable"
        numeric amount
        varchar description
        varchar payment_method
        date expense_date
        timestamptz created_at
        timestamptz updated_at
    }

    PASSWORD_RESETS {
        serial id PK
        int user_id FK
        varchar token_hash
        timestamptz expires_at
        smallint used
        timestamptz created_at
    }
```

---

## 2. PostgreSQL (Supabase) schema

Run this in **Supabase Dashboard → SQL Editor** (or let the backend create it
automatically with `npm start` / `npm run db:init`).

```sql
-- USERS --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'INR',
  monthly_budget NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CATEGORIES ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name VARCHAR(60) NOT NULL,
  icon VARCHAR(40) NOT NULL DEFAULT 'Wallet',
  color VARCHAR(16) NOT NULL DEFAULT '#0e9f6e',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_categories_user_name UNIQUE (user_id, name)
);

-- EXPENSES -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  category_id INTEGER NULL REFERENCES categories (id) ON DELETE SET NULL,
  amount NUMERIC(12, 2) NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  payment_method VARCHAR(30) NOT NULL DEFAULT 'Cash',
  expense_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON expenses (user_id, expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_category  ON expenses (category_id);

-- PASSWORD RESETS ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS password_resets (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets (user_id);
```

> **Row Level Security (RLS):** Walora talks to Supabase through the direct
> Postgres connection string (not the anon REST API), and every query is
> scoped by `user_id` from the verified JWT. If you also expose these tables via
> Supabase's auto-generated REST API, enable RLS on all four tables and avoid
> exposing them publicly.

---

## 3. Tables

### 3.1 `users`

| Column | Type (Postgres) | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `SERIAL` | PK | Auto-increment |
| `name` | `VARCHAR(80)` | NOT NULL | 2–80 characters |
| `email` | `VARCHAR(160)` | NOT NULL, UNIQUE | Stored lower-cased/trimmed |
| `password_hash` | `VARCHAR(255)` | NOT NULL | bcrypt hash (10 rounds) |
| `currency` | `VARCHAR(8)` | NOT NULL, default `'INR'` | One of `INR, USD, EUR, GBP, AED, CAD, AUD, SGD, JPY` |
| `monthly_budget` | `NUMERIC(12,2)` | NOT NULL, default `0` | `0` means budget tracking off |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, default `NOW()` | Updated on profile/password change |

### 3.2 `categories`

| Column | Type (Postgres) | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `SERIAL` | PK | |
| `user_id` | `INTEGER` | NOT NULL, FK → `users.id` ON DELETE CASCADE | Owner |
| `name` | `VARCHAR(60)` | NOT NULL, max 40 chars validated | Unique per user (`uq_categories_user_name`) |
| `icon` | `VARCHAR(40)` | NOT NULL, default `'Wallet'` | Lucide icon name (letters/digits, e.g. `ShoppingBasket`, `BusFront`) |
| `color` | `VARCHAR(16)` | NOT NULL, default `'#0e9f6e'` | Hex colour `#RRGGBB` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `NOW()` | |

When a new account registers, 10 default categories are inserted automatically.

### 3.3 `expenses`

| Column | Type (Postgres) | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `SERIAL` | PK | |
| `user_id` | `INTEGER` | NOT NULL, FK → `users.id` ON DELETE CASCADE | Owner |
| `category_id` | `INTEGER` | NULL, FK → `categories.id` ON DELETE SET NULL | `NULL` = Uncategorized |
| `amount` | `NUMERIC(12,2)` | NOT NULL | Must be > 0 and ≤ 1,000,000,000 (rounded to 2 decimals) |
| `description` | `VARCHAR(255)` | NOT NULL, default `''` | Optional free text |
| `payment_method` | `VARCHAR(30)` | NOT NULL, default `'Cash'` | `Cash, UPI, Credit Card, Debit Card, Net Banking, Wallet, Other` |
| `expense_date` | `DATE` | NOT NULL | Calendar date `YYYY-MM-DD` (no timezone shifting) |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, default `NOW()` | |

Indexes:

- `idx_expenses_user_date (user_id, expense_date)` — powers list filtering, trend, monthly and daily reports.
- `idx_expenses_category (category_id)` — joins/aggregations by category.

When a category is deleted, its expenses are **not** deleted: `category_id` becomes
`NULL` and the UI shows them as **Uncategorized**.

### 3.4 `password_resets`

| Column | Type (Postgres) | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `SERIAL` | PK | |
| `user_id` | `INTEGER` | NOT NULL, FK → `users.id` ON DELETE CASCADE | |
| `token_hash` | `VARCHAR(255)` | NOT NULL | SHA-256 hash of the reset code; raw code is never stored |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | 15 minutes from generation |
| `used` | `SMALLINT` | NOT NULL, default `0` | `1` = used/invalidated |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `NOW()` | |

Requesting a new code marks all previous unused codes for that user as used.

---

## 4. Default seeded categories

Each new user receives:

| Order | Name | Icon | Colour |
| --- | --- | --- | --- |
| 1 | Food & Dining | `UtensilsCrossed` | `#f97316` |
| 2 | Groceries | `ShoppingBasket` | `#22c55e` |
| 3 | Travel | `BusFront` | `#3b82f6` |
| 4 | Education | `GraduationCap` | `#8b5cf6` |
| 5 | Shopping | `ShoppingBag` | `#ec4899` |
| 6 | Bills & Utilities | `ReceiptText` | `#eab308` |
| 7 | Health | `HeartPulse` | `#ef4444` |
| 8 | Entertainment | `Clapperboard` | `#06b6d4` |
| 9 | Rent & Housing | `House` | `#14b8a6` |
| 10 | Other | `Wallet` | `#64748b` |

---

## 5. SQLite fallback

If no Supabase/Postgres environment variables are set (or `DB_CLIENT=sqlite`), the
backend uses Node's built-in `node:sqlite` with the file `backend/data/walora.sqlite`
(configurable through `SQLITE_PATH`). The logical schema is the same:

- `INTEGER PRIMARY KEY AUTOINCREMENT` instead of `SERIAL`
- `TEXT` for strings, `REAL` for amounts/budget, `INTEGER` for flags
- `FOREIGN KEY` clauses with `ON DELETE CASCADE` / `ON DELETE SET NULL`
- `PRAGMA foreign_keys = ON` and WAL journal mode enabled on open

The fallback exists for local development and demos; **Supabase PostgreSQL is the intended
cloud database**.

---

## 6. Connecting Supabase

1. Create a project at [supabase.com](https://supabase.com) (free tier is enough).
   Pick a region close to your users (for example **South Asia (Mumbai)** `ap-south-1`);
   the "Auto" option may choose a distant region, which makes every query noticeably slower.
2. Wait until the project status in the dashboard shows **Healthy**.
3. Click **Connect** (top bar) and copy a connection string:
   - **Direct connection** — `postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres`.
     Lowest latency, but `db.<project-ref>.supabase.co` resolves to IPv6 only. Use this
     when your network/server has IPv6 (the included setup uses this).
   - **Session pooler** — `postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres`
     (or `aws-1-<region>…` for newer projects). Works over IPv4. Always copy the exact
     host shown in the Connect dialog.
   - The **Transaction pooler** (port `6543`) also works with `pg`, but the session
     pooler/direct connection is recommended because pooled connections are flaky on
     some networks and slow on the first handshake.
4. Put the URI in `backend/.env`:

   ```env
   DB_CLIENT=postgres
   DATABASE_URL=postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres
   ```

   URL-encode special characters in the password (for example `@` → `%40`, `#` → `%23`).
5. Start the backend:

   ```bash
   cd backend
   npm start
   ```

   Tables are created automatically (`CREATE TABLE IF NOT EXISTS`). Check
   `http://localhost:5000/api/health` — it should report `"database": "postgres"`.
6. Optional demo data: `npm run seed` (creates `demo@walora.app` / `Demo@1234`).

> **Note:** In development, tables are created with the privileges of the `postgres`
> role and the Data API can stay disabled — Walora only uses the direct PostgreSQL
> connection. Run the SQL from section 2 manually in the SQL Editor if you prefer to
> provision the schema yourself.

### SSL behaviour

- Remote hosts (including Supabase poolers) use SSL automatically.
- `DB_SSL=false` disables SSL explicitly (for example for a local Postgres server).
- `DB_SSL=true` forces SSL on.
- A `sslmode=require` parameter in the URL also enables SSL.
