# ExpenseFlow — Personal Expense Tracker

A modern personal finance dashboard built with **React 19**, **TypeScript**, **Vite**, and **Tailwind CSS v4**, featuring a synchronized Light/Dark **Claret frosted-glass** design system.

## Highlights

- **Claret Frosted-Glass Dashboard**: Uniform single-screen desktop layout with floating Icon Dock, smooth micro-transitions (`prefers-reduced-motion` aware), and synchronized Light / Dark theme tokens.
- **Full Transaction Workflow**: Add, edit, filter (type, category, search), delete with 5-second **Undo toast**, and live Vietnamese currency formatting with `,` thousand separators + quick `+000` helper.
- **Dynamic Financial Analytics**:
  - Real-time **Month-over-Month / Quarter-over-Quarter / Year-over-Year** KPI comparisons.
  - 6-month cashflow bar chart, category spending donut, and daily spending trend chart with average reference line and peak detection.
  - Interactive **Monthly & Per-Category Budgets** and **Savings Goals** with inline fund contributions.
- **Daily-Use Utilities (Offline-First)**:
  - Persistent `localStorage` state (no backend required).
  - **Custom Categories** (custom color & icon picker) and **Recurring Transactions** (1-click apply to current month).
  - **Export CSV** (UTF-8 BOM for Microsoft Excel / Google Sheets) and **Export / Import JSON** full backups.
- **Keyboard Shortcuts**:
  - `N` — Open Add Transaction modal
  - `1`–`5` — Switch between `Overview`, `Transactions`, `Budgets`, `Analytics`, and `Settings`
  - `Esc` — Close modal

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4, CSS Custom Properties (Light/Dark tokens), `lucide-react`
- **Quality & Testing**: ESLint (Flat Config), Vitest

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run linter
npm run lint

# Run unit tests
npm run test

# Build for production
npm run build
```

> **Windows PowerShell note**: If PowerShell blocks `npm.ps1`, run commands with `npm.cmd` (e.g. `npm.cmd run dev`) or enable local scripts with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

## Project Structure

```text
src/
├── components/
│   ├── AddTransactionModal.tsx   # Add & edit transaction modal
│   ├── AnalyticsView.tsx         # Month / Quarter / Year analytics
│   ├── BudgetGrid.tsx            # Editable per-category budgets
│   ├── CashflowChart.tsx         # Dynamic 6-month income vs expense chart
│   ├── CategoryBreakdown.tsx     # Monthly budget progress & top categories
│   ├── CategoryIcon.tsx          # Dynamic icon renderer
│   ├── CurrencyInput.tsx         # Live comma-formatted VND input + "+000"
│   ├── DailySpendingChart.tsx    # Daily / monthly spending trend chart
│   ├── SavingsGoalsCard.tsx      # Savings goals & quick contributions
│   ├── SettingsView.tsx          # Recurring items, custom categories, CSV/JSON backup
│   ├── Sidebar.tsx               # Sticky floating Claret Icon Dock + mobile drawer
│   ├── SpendingDonutCard.tsx     # Category distribution donut chart
│   ├── SummaryCards.tsx          # 4 KPI cards with MoM/QoQ/YoY deltas
│   ├── Topbar.tsx                # Dynamic greeting, month switcher, theme toggle
│   └── TransactionList.tsx       # Filterable transaction list with edit/delete
├── data/mockData.ts              # Default categories, budgets, goals & 6-month seed
├── hooks/
│   ├── useLocalStorage.ts        # Persistent browser storage hook
│   └── useTheme.ts               # Synchronized Light/Dark theme hook
├── types/transaction.ts          # Domain TypeScript interfaces
└── utils/
    ├── backup.ts                 # CSV (UTF-8 BOM) & JSON backup/restore
    ├── finance.ts                # Pure aggregation & MoM calculation helpers
    ├── format.ts                 # Currency, compact number & date formatters
    └── __tests__/                # Vitest unit test suites
```

## Cloud Sync (Optional — Supabase) & PWA

ExpenseFlow works 100% offline out-of-the-box via `localStorage` and includes a **Progressive Web App (PWA)** manifest + service worker so you can install it directly to your phone or desktop home screen.

To enable optional multi-device **Cloud Sync** with Supabase (Auth + PostgreSQL + Row Level Security):

1. Create a free project at [supabase.com](https://supabase.com) and run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor.
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Restart the dev server and sign in under **Cài đặt & Dữ liệu → Cloud Sync & PWA**.

## Deployment

Ready for 1-click deployment on **Vercel** (`vercel.json` included) or **Netlify** (`npm run build`, publish directory `dist`).
