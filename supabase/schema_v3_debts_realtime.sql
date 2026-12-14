-- ExpenseFlow v3: Debts / Loans table + Supabase Realtime Publication
-- Run this SQL once in your Supabase project's SQL Editor (idempotent & safe to re-run).

-- 1. Debts / Loans table (Lend = Phải thu, Borrow = Phải trả)
create table if not exists public.debts (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('lend', 'borrow')),
  person_name text not null,
  amount bigint not null check (amount > 0),
  paid_amount bigint not null default 0 check (paid_amount >= 0),
  wallet_id text,
  due_date text,
  note text,
  status text not null default 'open' check (status in ('open', 'settled')),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists idx_debts_user_status
  on public.debts (user_id, status, due_date);

-- 2. Enable Row Level Security
alter table public.debts enable row level security;

drop policy if exists "debts_select_own" on public.debts;
create policy "debts_select_own" on public.debts
  for select using (auth.uid() = user_id);

drop policy if exists "debts_insert_own" on public.debts;
create policy "debts_insert_own" on public.debts
  for insert with check (auth.uid() = user_id);

drop policy if exists "debts_update_own" on public.debts;
create policy "debts_update_own" on public.debts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "debts_delete_own" on public.debts;
create policy "debts_delete_own" on public.debts
  for delete using (auth.uid() = user_id);

-- 3. Enable Supabase Realtime for live multi-device sync (idempotent)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'transactions',
    'wallets',
    'debts',
    'savings_goals',
    'user_settings'
  ]
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;
