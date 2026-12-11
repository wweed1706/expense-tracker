-- ExpenseFlow Cloud Sync Schema (Supabase PostgreSQL + RLS)
-- Run this SQL once in your Supabase project's SQL Editor.

create table if not exists public.user_finance_snapshots (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security so every user can only access their own snapshot
alter table public.user_finance_snapshots enable row level security;

create policy "Users can read own finance snapshot"
  on public.user_finance_snapshots
  for select
  using (auth.uid() = user_id);

create policy "Users can insert own finance snapshot"
  on public.user_finance_snapshots
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update own finance snapshot"
  on public.user_finance_snapshots
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own finance snapshot"
  on public.user_finance_snapshots
  for delete
  using (auth.uid() = user_id);
