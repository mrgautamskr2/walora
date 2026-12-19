# Walora — API Documentation

Base URL (local): `http://localhost:5000`

All endpoints return JSON. Protected endpoints require a Bearer token obtained from
`/api/auth/register` or `/api/auth/login`:

```
Authorization: Bearer <JWT_TOKEN>
```

Tokens expire after `JWT_EXPIRES_IN` (default `7d`).

---

## Response envelope

### Success

```json
{
  "success": true,
  "message": "Human readable message (optional on some GETs).",
  "data": { }
}
```

### Error

```json
{
  "success": false,
  "message": "What went wrong.",
  "errors": {
    "fieldName": "Field specific message."
  }
}
```

`errors` is only present for validation/business errors tied to form fields.

### Status codes

| Code | Meaning |
| --- | --- |
| `200` | OK |
| `201` | Created (register, create expense, create category) |
| `400` | Bad request / validation tied to business logic (wrong password, invalid reset code) |
| `401` | Missing/invalid token, wrong email or password |
| `403` | CORS origin not allowed |
| `404` | Resource not found |
| `409` | Duplicate email / category name |
| `422` | Request body validation failed |
| `500` | Unexpected server error |
| `503` | Database unavailable / not configured |

---

## Health

### `GET /api/health`

Public. Returns the running status and which database backend is active.

```json
{
  "success": true,
  "message": "Walora API is running.",
  "data": {
    "database": "postgres",
    "uptimeSeconds": 1249,
    "timestamp": "2026-12-19T12:04:31.764Z"
  }
}
```

`database` is `"postgres"` (Supabase) or `"sqlite"` (local fallback).

---

## Authentication (`/api/auth`)

### `POST /api/auth/register`

Public. Creates an account, inserts the 10 default categories and returns a token.

**Body**

| Field | Type | Rules |
| --- | --- | --- |
| `name` | string | required, 2–80 characters |
| `email` | string | required, valid email, max 160 |
| `password` | string | required, ≥ 8 chars, at least one letter and one number |

```json
{
  "name": "Gautam Sharma",
  "email": "gautam@example.com",
  "password": "Secret@123"
}
```

**Response `201`**

```json
{
  "success": true,
  "message": "Account created successfully. Welcome to Walora!",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": 2,
      "name": "Gautam Sharma",
      "email": "gautam@example.com",
      "currency": "INR",
      "monthlyBudget": 0,
      "createdAt": "2026-12-19 12:12:47"
    }
  }
}
```

**Errors:** `409` email already exists, `422` validation.

---

### `POST /api/auth/login`

Public. Email + password login.

**Body**

```json
{ "email": "demo@walora.app", "password": "Demo@1234" }
```

**Response `200`**

```json
{
  "success": true,
  "message": "Welcome back, Demo!",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": 1,
      "name": "Demo User",
      "email": "demo@walora.app",
      "currency": "INR",
      "monthlyBudget": 25000,
      "createdAt": "2026-12-19 11:58:02"
    }
  }
}
```

**Errors:** `401` invalid email or password, `422` validation.

---

### `GET /api/auth/me`

Protected. Returns the signed-in user for the token.

**Response `200`**

```json
{ "success": true, "data": { "user": { "id": 1, "name": "Demo User", "email": "demo@walora.app", "currency": "INR", "monthlyBudget": 25000, "createdAt": "2026-12-19 11:58:02" } } }
```

**Errors:** `401` missing/invalid/expired token.

---

### `PUT /api/auth/profile`

Protected. Partial update — send only the fields you want to change.

**Body (all optional)**

| Field | Type | Rules |
| --- | --- | --- |
| `name` | string | 2–80 characters |
| `email` | string | valid email, unique |
| `currency` | string | one of `INR, USD, EUR, GBP, AED, CAD, AUD, SGD, JPY` |
| `monthlyBudget` | number | 0–1,000,000,000; rounded to 2 decimals; `0` turns budget tracking off |

```json
{ "currency": "INR", "monthlyBudget": 25000 }
```

**Response `200`**

```json
{ "success": true, "message": "Profile updated successfully.", "data": { "user": { "id": 1, "name": "Demo User", "email": "demo@walora.app", "currency": "INR", "monthlyBudget": 25000, "createdAt": "2026-12-19 11:58:02" } } }
```

**Errors:** `409` email in use, `422` validation.

---

### `PUT /api/auth/password`

Protected. Changes the password after verifying the current one.

**Body**

```json
{ "currentPassword": "Demo@1234", "newPassword": "NewSecret@123" }
```

`newPassword` must be ≥ 8 characters with at least one letter and one number.

**Response `200`**

```json
{ "success": true, "message": "Password updated successfully.", "data": { "changed": true } }
```

**Errors:** `400` current password incorrect (also sets `errors.currentPassword`), `422` weak/missing new password.

---

### `POST /api/auth/forgot-password`

Public. Generates a 15-minute reset code. This project does not include an email
delivery service, so the reset code is **returned directly** in the response (a note in
the UI explains this). The database stores only its SHA-256 hash.

**Body**

```json
{ "email": "demo@walora.app" }
```

**Response `200`**

```json
{
  "success": true,
  "message": "Reset code generated successfully.",
  "data": {
    "email": "demo@walora.app",
    "resetToken": "c3f5f58ee948d547c843766696dfdff02cc850670543ae94",
    "expiresInMinutes": 15,
    "note": "Email delivery is not configured in this project, so the reset code is returned here directly. It expires in 15 minutes."
  }
}
```

**Errors:** `404` no account with this email, `422` invalid email.

---

### `POST /api/auth/reset-password`

Public. Sets a new password using the reset code.

**Body**

```json
{ "token": "c3f5f58ee948d547c843766696dfdff02cc850670543ae94", "password": "Reset@1234" }
```

**Response `200`**

```json
{
  "success": true,
  "message": "Password reset successfully. You can sign in with your new password now.",
  "data": { "reset": true }
}
```

**Errors:** `400` invalid/used/expired code, `422` weak password or missing token.

---

## Expenses (`/api/expenses`) — all protected

An expense object:

```json
{
  "id": 106,
  "amount": 100,
  "description": "Groceries",
  "date": "2026-12-19",
  "paymentMethod": "UPI",
  "categoryId": 3,
  "category": {
    "id": 3,
    "name": "Groceries",
    "icon": "ShoppingBasket",
    "color": "#22c55e"
  },
  "createdAt": "2026-12-19 12:01:11",
  "updatedAt": "2026-12-19 12:01:11"
}
```

`category` is `null` for uncategorized expenses.

### `GET /api/expenses`

Lists the user's expenses with filtering, sorting and pagination.

**Query parameters**

| Param | Default | Description |
| --- | --- | --- |
| `page` | `1` | Page number (≥ 1) |
| `limit` | `10` | Rows per page, capped at `1000` |
| `sort` | `date_desc` | `date_desc`, `date_asc`, `amount_desc`, `amount_asc`, `newest` |
| `search` | — | Case-insensitive match on description, category name, payment method (max 100 chars) |
| `categoryId` | — | Numeric category id, or `uncategorized` for `category_id IS NULL` |
| `paymentMethod` | — | One of the valid payment methods |
| `from` | — | Inclusive start date `YYYY-MM-DD` |
| `to` | — | Inclusive end date `YYYY-MM-DD` (must be ≥ `from`) |

**Example**

```
GET /api/expenses?page=1&limit=10&sort=date_desc&search=groceries&categoryId=3&paymentMethod=UPI&from=2026-12-01&to=2026-12-31
```

**Response `200`**

```json
{
  "success": true,
  "data": {
    "items": [ /* expense objects */ ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 106,
      "totalPages": 11,
      "hasNext": true,
      "hasPrev": false
    },
    "summary": {
      "totalAmount": 62691,
      "count": 106
    }
  }
}
```

`summary.totalAmount` is the total of **all rows matching the filters** (not just the
current page).

**Errors:** `400` invalid `from`/`to` date or `from > to`, `401`.

---

### `GET /api/expenses/:id`

Returns one expense owned by the user.

**Response `200`**

```json
{ "success": true, "data": { "expense": { /* expense object */ } } }
```

**Errors:** `404` expense not found.

---

### `POST /api/expenses`

Creates an expense.

**Body**

| Field | Type | Rules |
| --- | --- | --- |
| `amount` | number | required, > 0, ≤ 1,000,000,000, rounded to 2 decimals |
| `categoryId` | number | required, must be an existing category owned by the user |
| `date` | string | required, valid calendar date `YYYY-MM-DD` (not in the future is enforced by the UI) |
| `description` | string | optional, max 255 characters |
| `paymentMethod` | string | required, one of `Cash`, `UPI`, `Credit Card`, `Debit Card`, `Net Banking`, `Wallet`, `Other` |

```json
{
  "amount": 100,
  "categoryId": 3,
  "date": "2026-12-19",
  "description": "Groceries",
  "paymentMethod": "UPI"
}
```

**Response `201`**

```json
{ "success": true, "message": "Expense added successfully.", "data": { "expense": { /* expense object */ } } }
```

**Errors:** `404`/`422` category not owned or missing, `422` validation, `401`.

---

### `PUT /api/expenses/:id`

Replaces an expense (same body rules as `POST /api/expenses`).

**Response `200`**

```json
{ "success": true, "message": "Expense updated successfully.", "data": { "expense": { /* expense object */ } } }
```

**Errors:** `404` expense not found, `422` validation / invalid category, `401`.

---

### `DELETE /api/expenses/:id`

**Response `200`**

```json
{ "success": true, "message": "Expense deleted successfully.", "data": { "id": 106 } }
```

**Errors:** `404` expense not found, `401`.

---

### `DELETE /api/expenses`

Deletes **all** expenses belonging to the signed-in user. Categories, profile and
account remain untouched.

**Response `200`**

```json
{
  "success": true,
  "message": "All 106 expenses deleted successfully.",
  "data": { "deleted": 106 }
}
```

When there is nothing to delete the message is `"You have no expenses to delete."`
and `deleted` is `0`.

---

## Categories (`/api/categories`) — all protected

A category object:

```json
{
  "id": 3,
  "name": "Groceries",
  "icon": "ShoppingBasket",
  "color": "#22c55e",
  "totalSpent": 5640,
  "expenseCount": 17,
  "createdAt": "2026-12-19 11:58:02"
}
```

### `GET /api/categories`

Lists the user's categories with all-time spend and expense count per category.

**Response `200`**

```json
{ "success": true, "data": { "categories": [ /* category objects */ ] } }
```

---

### `POST /api/categories`

**Body**

| Field | Type | Rules |
| --- | --- | --- |
| `name` | string | required, max 40 characters, unique per user (case-insensitive duplicate check) |
| `icon` | string | optional, 1–40 letters/digits (lucide icon name), default `Wallet` |
| `color` | string | optional, hex `#RRGGBB`, default `#0e9f6e` |

```json
{ "name": "Freelance Tools", "icon": "Laptop", "color": "#0ea5e9" }
```

**Response `201`**

```json
{ "success": true, "message": "Category created successfully.", "data": { "category": { /* category object */ } } }
```

**Errors:** `409` duplicate name, `422` validation.

---

### `PUT /api/categories/:id`

Updates a category (any of `name`, `icon`, `color`).

**Response `200`**

```json
{ "success": true, "message": "Category updated successfully.", "data": { "category": { /* category object */ } } }
```

**Errors:** `404` not found / not owned, `409` duplicate name, `422` validation.

---

### `DELETE /api/categories/:id`

Deletes the category. Its expenses are **kept** and become uncategorized
(`category_id = NULL`).

**Response `200`**

```json
{
  "success": true,
  "message": "Category deleted. 4 expenses moved to Uncategorized.",
  "data": { "id": 11, "movedExpenses": 4 }
}
```

**Errors:** `404` not found / not owned, `401`.

---

## Reports (`/api/reports`) — all protected

All report endpoints accept an optional `today=YYYY-MM-DD` query parameter so the
frontend can pass the user's local calendar date; otherwise the server's UTC date is
used. Amounts are plain numbers.

### `GET /api/reports/summary?today=YYYY-MM-DD`

Dashboard headline figures.

**Response `200`**

```json
{
  "success": true,
  "data": {
    "today": "2026-12-19",
    "month": "2026-12",
    "totalExpense": 62691,
    "totalCount": 106,
    "avgExpense": 591.42,
    "todayExpense": 370,
    "todayCount": 3,
    "weekExpense": 2738,
    "weekCount": 10,
    "weekStart": "2026-12-13",
    "weekEnd": "2026-12-19",
    "monthExpense": 14182,
    "monthCount": 23,
    "lastMonthExpense": 19849,
    "lastMonthCount": 33,
    "monthChangePercent": -28.6,
    "daysElapsed": 19,
    "avgPerDay": 746.42,
    "dailyAvgLast7": 428.86,
    "monthlyBudget": 25000,
    "budgetUsedPercent": 56.7,
    "budgetRemaining": 10818,
    "budgetExceeded": false,
    "biggestExpense": { /* expense object or null */ }
  }
}
```

### `GET /api/reports/categories`

Category-wise breakdown for a range, a month, or all time.

**Query:** `from`, `to`, `month=YYYY-MM`, `today`. If neither `from`/`to` nor `month`
is given, all time is used.

**Response `200`**

```json
{
  "success": true,
  "data": {
    "from": null,
    "to": null,
    "total": 62691,
    "items": [
      {
        "categoryId": 9,
        "name": "Rent & Housing",
        "icon": "House",
        "color": "#14b8a6",
        "total": 26000,
        "count": 4,
        "percentage": 41.5
      }
    ]
  }
}
```

Uncategorized expenses appear with `categoryId: null`, `name: "Uncategorized"`.

### `GET /api/reports/monthly?months=12&today=YYYY-MM-DD`

Monthly totals for the last N months (default `6`, clamped to `1`–`24`), oldest → newest.
Months with no expenses are included with `total: 0, count: 0`.

```json
{
  "success": true,
  "data": {
    "months": [
      { "month": "2026-11", "total": 19849, "count": 33 },
      { "month": "2026-12", "total": 14182, "count": 23 }
    ],
    "average": 15672.75
  }
}
```

### `GET /api/reports/trend?days=30&today=YYYY-MM-DD`

Daily spending series for the last N days (default `30`, clamped to `7`–`365`), one
entry per calendar day including zero-spend days.

```json
{
  "success": true,
  "data": {
    "days": 30,
    "from": "2026-11-20",
    "to": "2026-12-19",
    "items": [
      { "date": "2026-11-20", "total": 0, "count": 0 },
      { "date": "2026-12-19", "total": 370, "count": 3 }
    ]
  }
}
```

### `GET /api/reports/monthly-report?month=YYYY-MM&today=YYYY-MM-DD`

Full report for one month (default: current month).

```json
{
  "success": true,
  "data": {
    "month": "2026-12",
    "monthLabel": "December 2026",
    "from": "2026-12-01",
    "to": "2026-12-31",
    "daysInMonth": 31,
    "today": "2026-12-19",
    "totals": {
      "total": 14182,
      "count": 23,
      "avgPerDay": 457.48,
      "avgPerExpense": 616.61,
      "activeDays": 15,
      "biggestExpense": { /* expense object or null */ }
    },
    "peakDay": { "date": "2026-12-03", "total": 7592, "count": 2 },
    "previous": {
      "month": "2026-11",
      "monthLabel": "November 2026",
      "total": 19849,
      "count": 33,
      "changeAmount": -5667,
      "changePercent": -28.6
    },
    "daily": [ { "date": "2026-12-01", "day": 1, "total": 0, "count": 0 } ],
    "categories": [ /* same shape as /reports/categories items */ ],
    "paymentMethods": [
      { "method": "Net Banking", "total": 8052, "count": 4, "percentage": 56.8 }
    ],
    "topExpenses": [
      { "id": 77, "amount": 6500, "description": "Monthly rent", "date": "2026-12-03", "paymentMethod": "Net Banking", "category": { "id": 9, "name": "Rent & Housing", "icon": "House", "color": "#14b8a6" } }
    ],
    "budget": {
      "monthlyBudget": 25000,
      "usedPercent": 56.7,
      "remaining": 10818,
      "isOver": false
    }
  }
}
```

**Errors:** `400` invalid month format.

### `GET /api/reports/analytics?days=90&today=YYYY-MM-DD`

All-time analytics plus a trend window (`days` default `90`; the trend window is clamped
to `7`–`365` days).

```json
{
  "success": true,
  "data": {
    "generatedFor": "2026-12-19",
    "totals": {
      "totalExpense": 62691,
      "totalCount": 106,
      "activeDays": 74,
      "avgPerExpense": 591.42,
      "avgPerActiveDay": 847.18,
      "highestDay": { "date": "2026-12-03", "total": 7592, "count": 2 },
      "biggestExpense": { /* expense object */ },
      "averageMonthly": 15672.75
    },
    "monthly": [ { "month": "2026-11", "monthLabel": "Nov 2026", "total": 19849, "count": 33 } ],
    "trend": { "days": 90, "from": "2026-09-21", "to": "2026-12-19", "items": [ /* daily points */ ] },
    "weekday": [
      { "weekday": 0, "label": "Mon", "total": 6000, "count": 12, "percentage": 9.6 }
    ],
    "paymentMethods": [ { "method": "UPI", "total": 18000, "count": 45, "percentage": 28.7 } ],
    "categories": [ /* same shape as /reports/categories items */ ],
    "topExpenses": [ /* 5 biggest expenses */ ],
    "insights": [
      { "id": "top-category", "type": "category", "title": "Rent & Housing is your biggest category", "description": "..." }
    ]
  }
}
```

Insight `type` values map to icons in the UI: `start`, `category`, `payment`,
`weekday`, `trend`, `peak`, `average`. When there are no expenses, `insights`
contains a single `start` insight.

---

## Frontend integration notes

- Axios (`frontend/src/services/api.js`) uses `baseURL = VITE_API_URL || '/api'`; Vite
  proxies `/api` to `http://localhost:5000` in development.
- The request interceptor attaches `Authorization: Bearer <token>` from
  `localStorage.walora_token`.
- The response interceptor unwraps `response.data` (the envelope) and on a `401`
  (except auth endpoints) dispatches `walora:unauthorized`, which signs the user out.
- All API errors are normalized to `{ message, status, errors, isApiError }`.
- The frontend sends `today` (local `YYYY-MM-DD`) to every report endpoint so totals
  match the user's timezone rather than the server's.
