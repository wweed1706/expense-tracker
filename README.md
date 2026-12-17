# LifeFlow — Personal Life & Finance OS (Claret Dashboard)

A full-spectrum personal self-tracking & finance web application (**Life OS**) built with **React 19**, **TypeScript**, **Vite 8**, **Tailwind CSS v4**, and **Supabase (Auth + Normalized PostgreSQL + RLS + Realtime)**, featuring a synchronized Light/Dark **Claret frosted-glass** design system and an integrated **AI Holistic Life Coach**.

**Live Demo**: https://expense-tracker-eight-jade-43.vercel.app

## Highlights

- **Claret Frosted-Glass Dashboard**: Responsive single-screen layout with a viewport-sticky floating Icon Dock, synchronized Light (default) / Dark theme tokens, smooth micro-transitions (`prefers-reduced-motion` aware), and custom Claret glass PWA icons.
- **Auth-Gated Cloud Persistence (Supabase)**:
  - Mandatory Sign Up / Sign In screen with session inactivity timeout and inline display-name editing.
  - Normalized relational PostgreSQL schema (`wallets`, `transactions`, `categories`, `recurring_items`, `savings_goals`, `debts`, `user_settings`) protected by **Row Level Security (RLS)** with automatic one-time migration from legacy snapshots.
  - **Supabase Realtime** multi-device live sync (`Live` indicator in Topbar).
- **Multi-Wallet & Internal Transfers**:
  - Track real-time balances across **Cash**, **Bank**, **E-Wallet (MoMo)**, and **Credit Card** accounts plus Total Net Worth.
  - Internal wallet transfers update source/destination balances without double-counting into real Income, Expense, Cashflow charts, or Budgets.
- **Unified Floating AI Financial Assistant (`AiChatBubble`)**:
  - **Vietnamese Quick-Add NLP**: Type `"cà phê highlands 65k momo"` or `"chuyển 2tr từ ngân hàng sang momo"` directly in chat for instant live preview & 1-keystroke saving (`0đ`, instant local parser).
  - **Receipt OCR (`ReceiptScannerModal`)**: Snap or upload receipt images with client-side canvas compression and AI Vision extraction via `/api/ai/ocr`.
  - **Smart & Deep AI Financial Coach**: Instant statistical health score (0–100), category anomaly detection vs 3-month average, savings goal forecasting, plus conversational LLM advice via provider-agnostic Vercel Serverless Functions (supports **Google Gemini Free**, **DeepSeek**, and **OpenRouter**).
- **Debts & Loans Tracker (`DebtsView`)**:
  - Track **Lend (Phải thu)** and **Borrow (Phải trả)** with counterparty, due date, overdue alerts, partial repayments, and 1-click **Settle** with optional automatic wallet balance sync.
- **Proactive Budget Alerts & Analytics**:
  - Live **80% / 100%** warning banner on Overview and instant budget-impact toast when logging expenses.
  - Interactive 6-month Cashflow Chart with live month inspector, MoM / QoQ / YoY KPI comparisons, daily spending trend chart, category donut, and Savings Goals.
- **Utilities & Keyboard Shortcuts**:
  - Custom categories, recurring monthly items, UTF-8 BOM CSV export (Excel/Sheets), JSON v2 full backup/restore, and installable **PWA**.
  - Shortcuts: `N` (Add Transaction), `1`–`7` (`Overview`, `Wallets`, `Transactions`, `Debts`, `Budgets`, `Analytics`, `Settings`), `Esc` (Close modal / AI chat).

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8 (vendor & lazy route code-splitting), Tailwind CSS v4, `lucide-react`
- **Backend & Database**: Supabase Auth, PostgreSQL (Normalized Schema + RLS), Supabase Realtime, Vercel Serverless Functions (`api/ai/*`)
- **Quality & Testing**: ESLint (Flat Config), Vitest (23 unit tests across 6 suites), Global React Error Boundary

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

> **Windows PowerShell note**: If PowerShell blocks `npm.ps1`, run commands with `npm.cmd` (e.g. `npm.cmd run dev`).

## Supabase & AI Setup

1. Create a Supabase project and run the SQL migrations in order inside the SQL Editor:
   - [`supabase/schema_v2_normalized.sql`](./supabase/schema_v2_normalized.sql) — 6 normalized tables + RLS
   - [`supabase/schema_v3_debts_realtime.sql`](./supabase/schema_v3_debts_realtime.sql) — `debts` table + Realtime publication
   - [`supabase/schema_v4_optimizations.sql`](./supabase/schema_v4_optimizations.sql) — atomic ACID RPCs (`replace_all_finance_data`, `delete_wallet_safe`, `delete_category_safe`), composite indexes, data constraints & RLS `initPlan` performance optimization
   - [`supabase/schema_v5_life_os.sql`](./supabase/schema_v5_life_os.sql) — 7 Self-Tracking / Life OS tables (`habits`, `habit_logs`, `daily_metrics`, `tasks`, `focus_sessions`, `life_goals`, `learning_items`) + RLS + Realtime + atomic `replace_all_life_data` RPC
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. *(Optional — for AI Chat LLM & Receipt OCR)* Add server-side environment variables in **Vercel Project Settings → Environment Variables** (never use `VITE_` prefix):
   - `AI_PROVIDER`: `gemini` (free tier, supports Text + Vision OCR) or `openai-compatible` (DeepSeek / OpenRouter)
   - `AI_API_KEY`: your provider API key
   - `AI_MODEL`: e.g. `gemini-2.5-flash` / `gemini-3.6-flash` or `deepseek-chat`
   - `AI_BASE_URL`: only required for `openai-compatible` (e.g. `https://api.deepseek.com/v1`)

## Deployment

Connected to **Vercel** with automatic production deployments on push to `main` (`vercel.json` excludes `/api/*` from SPA rewrites).
