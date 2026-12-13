-- ExpenseFlow v2 Normalized Relational Schema (Supabase PostgreSQL + RLS)
-- Run this SQL once in your Supabase project's SQL Editor.
-- Safe to re-run (idempotent). Keeps legacy user_finance_snapshots intact for auto-migration.

-- 1. Wallets (Cash, Bank, E-Wallet, Credit Card)
create table if not exists public.wallets (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  type text not null check (type in ('cash', 'bank', 'ewallet', 'credit')),
  initial_balance bigint not null default 0,
  color text not null default '#8d1c3d',
  icon text not null default 'wallet',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 2. Categories
create table if not exists public.categories (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  type text not null check (type in ('income', 'expense')),
  color text not null,
  icon text not null,
  is_custom boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 3. Transactions (income, expense, and internal transfer)
create table if not exists public.transactions (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  amount bigint not null check (amount > 0),
  type text not null check (type in ('income', 'expense', 'transfer')),
  category_id text not null,
  wallet_id text,
  to_wallet_id text,
  date text not null,
  note text,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Ensure columns exist if an older transactions table was already present
alter table public.transactions add column if not exists category_id text not null default 'other';
alter table public.transactions add column if not exists wallet_id text;
alter table public.transactions add column if not exists to_wallet_id text;
alter table public.transactions add column if not exists note text;

create index if not exists idx_transactions_user_date
  on public.transactions (user_id, date desc);

create index if not exists idx_transactions_user_wallet
  on public.transactions (user_id, wallet_id);

-- 4. Recurring Items
create table if not exists public.recurring_items (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  amount bigint not null check (amount > 0),
  type text not null check (type in ('income', 'expense')),
  category_id text not null,
  wallet_id text,
  day_of_month integer not null check (day_of_month between 1 and 28),
  note text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.recurring_items add column if not exists wallet_id text;

-- 5. Savings Goals
create table if not exists public.savings_goals (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  target_amount bigint not null check (target_amount > 0),
  saved_amount bigint not null default 0 check (saved_amount >= 0),
  color text not null default '#8d1c3d',
  deadline text,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 6. User Settings (Budgets + Migration flag)
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  monthly_budget bigint not null default 12000000,
  category_budgets jsonb not null default '{}'::jsonb,
  migrated_from_snapshot boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security on all tables
alter table public.wallets enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.recurring_items enable row level security;
alter table public.savings_goals enable row level security;
alter table public.user_settings enable row level security;

-- Wallets policies
drop policy if exists "wallets_select_own" on public.wallets;
create policy "wallets_select_own" on public.wallets for select using (auth.uid() = user_id);
drop policy if exists "wallets_insert_own" on public.wallets;
create policy "wallets_insert_own" on public.wallets for insert with check (auth.uid() = user_id);
drop policy if exists "wallets_update_own" on public.wallets;
create policy "wallets_update_own" on public.wallets for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "wallets_delete_own" on public.wallets;
create policy "wallets_delete_own" on public.wallets for delete using (auth.uid() = user_id);

-- Categories policies
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own" on public.categories for select using (auth.uid() = user_id);
drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own" on public.categories for insert with check (auth.uid() = user_id);
drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own" on public.categories for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own" on public.categories for delete using (auth.uid() = user_id);

-- Transactions policies
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions for select using (auth.uid() = user_id);
drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions for insert with check (auth.uid() = user_id);
drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own" on public.transactions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions for delete using (auth.uid() = user_id);

-- Recurring items policies
drop policy if exists "recurring_select_own" on public.recurring_items;
create policy "recurring_select_own" on public.recurring_items for select using (auth.uid() = user_id);
drop policy if exists "recurring_insert_own" on public.recurring_items;
create policy "recurring_insert_own" on public.recurring_items for insert with check (auth.uid() = user_id);
drop policy if exists "recurring_update_own" on public.recurring_items;
create policy "recurring_update_own" on public.recurring_items for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "recurring_delete_own" on public.recurring_items;
create policy "recurring_delete_own" on public.recurring_items for delete using (auth.uid() = user_id);

-- Savings goals policies
drop policy if exists "goals_select_own" on public.savings_goals;
create policy "goals_select_own" on public.savings_goals for select using (auth.uid() = user_id);
drop policy if exists "goals_insert_own" on public.savings_goals;
create policy "goals_insert_own" on public.savings_goals for insert with check (auth.uid() = user_id);
drop policy if exists "goals_update_own" on public.savings_goals;
create policy "goals_update_own" on public.savings_goals for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "goals_delete_own" on public.savings_goals;
create policy "goals_delete_own" on public.savings_goals for delete using (auth.uid() = user_id);

-- User settings policies
drop policy if exists "settings_select_own" on public.user_settings;
create policy "settings_select_own" on public.user_settings for select using (auth.uid() = user_id);
drop policy if exists "settings_insert_own" on public.user_settings;
create policy "settings_insert_own" on public.user_settings for insert with check (auth.uid() = user_id);
drop policy if exists "settings_update_own" on public.user_settings;
create policy "settings_update_own" on public.user_settings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "settings_delete_own" on public.user_settings;
create policy "settings_delete_own" on public.user_settings for delete using (auth.uid() = user_id);
