-- ExpenseFlow v4: Atomic Transactional RPCs, Data Constraints, Indexes & RLS initPlan Optimization
-- Run this SQL once in your Supabase project's SQL Editor (idempotent & safe to re-run).

-- ============================================================================
-- 1. Missing Composite Indexes for Foreign-Like Lookups & Analytics
-- ============================================================================

create index if not exists idx_transactions_user_category
  on public.transactions (user_id, category_id);

create index if not exists idx_transactions_user_to_wallet
  on public.transactions (user_id, to_wallet_id)
  where to_wallet_id is not null;

create index if not exists idx_recurring_user_active
  on public.recurring_items (user_id, active);

-- ============================================================================
-- 2. Data Integrity Constraints (NOT VALID so legacy rows never block deploy)
-- ============================================================================

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'chk_transactions_date_iso'
  ) then
    alter table public.transactions
      add constraint chk_transactions_date_iso
      check (date ~ '^\d{4}-\d{2}-\d{2}$') not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'chk_transactions_transfer_wallets'
  ) then
    alter table public.transactions
      add constraint chk_transactions_transfer_wallets
      check (
        type <> 'transfer'
        or (wallet_id is not null and to_wallet_id is not null and wallet_id <> to_wallet_id)
      ) not valid;
  end if;

  if to_regclass('public.debts') is not null and not exists (
    select 1 from pg_constraint where conname = 'chk_debts_paid_lte_amount'
  ) then
    alter table public.debts
      add constraint chk_debts_paid_lte_amount
      check (paid_amount <= amount) not valid;
  end if;
end $$;

-- ============================================================================
-- 3. Automatic updated_at Trigger on user_settings
-- ============================================================================

create or replace function public.tg_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_user_settings_updated_at on public.user_settings;
create trigger trg_user_settings_updated_at
  before update on public.user_settings
  for each row
  execute function public.tg_touch_updated_at();

-- ============================================================================
-- 4. RLS Performance Upgrade: wrap (select auth.uid()) for Postgres initPlan caching
-- ============================================================================

-- Wallets
drop policy if exists "wallets_select_own" on public.wallets;
create policy "wallets_select_own" on public.wallets
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "wallets_insert_own" on public.wallets;
create policy "wallets_insert_own" on public.wallets
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "wallets_update_own" on public.wallets;
create policy "wallets_update_own" on public.wallets
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "wallets_delete_own" on public.wallets;
create policy "wallets_delete_own" on public.wallets
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Categories
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own" on public.categories
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own" on public.categories
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own" on public.categories
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own" on public.categories
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Transactions
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own" on public.transactions
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Recurring items
drop policy if exists "recurring_select_own" on public.recurring_items;
create policy "recurring_select_own" on public.recurring_items
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "recurring_insert_own" on public.recurring_items;
create policy "recurring_insert_own" on public.recurring_items
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "recurring_update_own" on public.recurring_items;
create policy "recurring_update_own" on public.recurring_items
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "recurring_delete_own" on public.recurring_items;
create policy "recurring_delete_own" on public.recurring_items
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Savings goals
drop policy if exists "goals_select_own" on public.savings_goals;
create policy "goals_select_own" on public.savings_goals
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "goals_insert_own" on public.savings_goals;
create policy "goals_insert_own" on public.savings_goals
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "goals_update_own" on public.savings_goals;
create policy "goals_update_own" on public.savings_goals
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "goals_delete_own" on public.savings_goals;
create policy "goals_delete_own" on public.savings_goals
  for delete to authenticated using ((select auth.uid()) = user_id);

-- User settings
drop policy if exists "settings_select_own" on public.user_settings;
create policy "settings_select_own" on public.user_settings
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "settings_insert_own" on public.user_settings;
create policy "settings_insert_own" on public.user_settings
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "settings_update_own" on public.user_settings;
create policy "settings_update_own" on public.user_settings
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "settings_delete_own" on public.user_settings;
create policy "settings_delete_own" on public.user_settings
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Debts (if v3 already applied)
do $$
begin
  if to_regclass('public.debts') is not null then
    execute 'drop policy if exists "debts_select_own" on public.debts';
    execute 'create policy "debts_select_own" on public.debts for select to authenticated using ((select auth.uid()) = user_id)';
    execute 'drop policy if exists "debts_insert_own" on public.debts';
    execute 'create policy "debts_insert_own" on public.debts for insert to authenticated with check ((select auth.uid()) = user_id)';
    execute 'drop policy if exists "debts_update_own" on public.debts';
    execute 'create policy "debts_update_own" on public.debts for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)';
    execute 'drop policy if exists "debts_delete_own" on public.debts';
    execute 'create policy "debts_delete_own" on public.debts for delete to authenticated using ((select auth.uid()) = user_id)';
  end if;
end $$;

-- ============================================================================
-- 5. Complete Realtime Publication Coverage (add categories & recurring_items)
-- ============================================================================

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'transactions',
    'wallets',
    'categories',
    'recurring_items',
    'savings_goals',
    'user_settings',
    'debts'
  ]
  loop
    if to_regclass('public.' || tbl) is not null and not exists (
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

-- ============================================================================
-- 6. Atomic Transactional RPCs (ACID, Single Round-Trip, RLS-Enforced)
-- ============================================================================

-- 6a. Safe Atomic Wallet Deletion (reassigns transactions, recurring_items & debts)
create or replace function public.delete_wallet_safe(
  p_wallet_id text,
  p_fallback_wallet_id text
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  if p_wallet_id is null or p_fallback_wallet_id is null or p_wallet_id = p_fallback_wallet_id then
    raise exception 'INVALID_FALLBACK_WALLET';
  end if;

  if not exists (
    select 1 from public.wallets where user_id = v_uid and id = p_fallback_wallet_id
  ) then
    raise exception 'FALLBACK_WALLET_NOT_FOUND';
  end if;

  -- Remove transfers exclusively between the deleted wallet and fallback wallet,
  -- because merging both ledgers into p_fallback_wallet_id cancels them out (double-entry invariant)
  delete from public.transactions
  where user_id = v_uid
    and type = 'transfer'
    and (
      (wallet_id = p_wallet_id and to_wallet_id = p_fallback_wallet_id)
      or (wallet_id = p_fallback_wallet_id and to_wallet_id = p_wallet_id)
    );

  update public.transactions
  set wallet_id = p_fallback_wallet_id
  where user_id = v_uid and wallet_id = p_wallet_id;

  update public.transactions
  set to_wallet_id = p_fallback_wallet_id
  where user_id = v_uid and to_wallet_id = p_wallet_id;

  update public.recurring_items
  set wallet_id = p_fallback_wallet_id
  where user_id = v_uid and wallet_id = p_wallet_id;

  if to_regclass('public.debts') is not null then
    update public.debts
    set wallet_id = p_fallback_wallet_id
    where user_id = v_uid and wallet_id = p_wallet_id;
  end if;

  delete from public.wallets
  where user_id = v_uid and id = p_wallet_id;
end;
$$;

-- 6b. Safe Atomic Category Deletion (reassigns transactions & recurring_items)
create or replace function public.delete_category_safe(
  p_category_id text,
  p_fallback_category_id text default 'other'
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
  v_fallback text := coalesce(nullif(trim(p_fallback_category_id), ''), 'other');
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  update public.transactions
  set category_id = v_fallback
  where user_id = v_uid and category_id = p_category_id;

  update public.recurring_items
  set category_id = v_fallback
  where user_id = v_uid and category_id = p_category_id;

  delete from public.categories
  where user_id = v_uid and id = p_category_id;
end;
$$;

-- 6c. Atomic Full-State Replacement (JSON Backup Restore / Sample Data / Legacy Migration)
-- Runs inside a single Postgres transaction: if ANY row violates a constraint,
-- ALL deletions and inserts roll back automatically — zero risk of data loss.
create or replace function public.replace_all_finance_data(
  p_payload jsonb,
  p_migrated boolean default false
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  insert into public.user_settings (
    user_id,
    monthly_budget,
    category_budgets,
    migrated_from_snapshot,
    updated_at
  )
  values (
    v_uid,
    coalesce((p_payload->>'monthly_budget')::bigint, 12000000),
    coalesce(p_payload->'category_budgets', '{}'::jsonb),
    coalesce(p_migrated, false),
    now()
  )
  on conflict (user_id) do update set
    monthly_budget = excluded.monthly_budget,
    category_budgets = excluded.category_budgets,
    migrated_from_snapshot = excluded.migrated_from_snapshot,
    updated_at = now();

  delete from public.transactions where user_id = v_uid;
  delete from public.recurring_items where user_id = v_uid;
  delete from public.savings_goals where user_id = v_uid;
  delete from public.categories where user_id = v_uid;
  delete from public.wallets where user_id = v_uid;

  if to_regclass('public.debts') is not null then
    delete from public.debts where user_id = v_uid;
  end if;

  if jsonb_typeof(p_payload->'wallets') = 'array' then
    insert into public.wallets (
      id, user_id, name, type, initial_balance, color, icon, is_default
    )
    select
      r.id,
      v_uid,
      r.name,
      r.type,
      coalesce(r.initial_balance, 0),
      coalesce(r.color, '#8d1c3d'),
      coalesce(r.icon, 'wallet'),
      coalesce(r.is_default, false)
    from jsonb_to_recordset(p_payload->'wallets') as r(
      id text,
      name text,
      type text,
      initial_balance bigint,
      color text,
      icon text,
      is_default boolean
    );
  end if;

  if jsonb_typeof(p_payload->'categories') = 'array' then
    insert into public.categories (
      id, user_id, label, type, color, icon, is_custom
    )
    select
      r.id,
      v_uid,
      r.label,
      r.type,
      r.color,
      r.icon,
      coalesce(r.is_custom, false)
    from jsonb_to_recordset(p_payload->'categories') as r(
      id text,
      label text,
      type text,
      color text,
      icon text,
      is_custom boolean
    );
  end if;

  if jsonb_typeof(p_payload->'transactions') = 'array' then
    insert into public.transactions (
      id, user_id, title, amount, type, category_id, wallet_id, to_wallet_id, date, note
    )
    select
      r.id,
      v_uid,
      r.title,
      r.amount,
      r.type,
      coalesce(r.category_id, 'other'),
      r.wallet_id,
      r.to_wallet_id,
      r.date,
      r.note
    from jsonb_to_recordset(p_payload->'transactions') as r(
      id text,
      title text,
      amount bigint,
      type text,
      category_id text,
      wallet_id text,
      to_wallet_id text,
      date text,
      note text
    );
  end if;

  if jsonb_typeof(p_payload->'recurring_items') = 'array' then
    insert into public.recurring_items (
      id, user_id, title, amount, type, category_id, wallet_id, day_of_month, note, active
    )
    select
      r.id,
      v_uid,
      r.title,
      r.amount,
      r.type,
      coalesce(r.category_id, 'other'),
      r.wallet_id,
      least(28, greatest(1, coalesce(r.day_of_month, 1))),
      r.note,
      coalesce(r.active, true)
    from jsonb_to_recordset(p_payload->'recurring_items') as r(
      id text,
      title text,
      amount bigint,
      type text,
      category_id text,
      wallet_id text,
      day_of_month integer,
      note text,
      active boolean
    );
  end if;

  if jsonb_typeof(p_payload->'savings_goals') = 'array' then
    insert into public.savings_goals (
      id, user_id, title, target_amount, saved_amount, color, deadline
    )
    select
      r.id,
      v_uid,
      r.title,
      r.target_amount,
      coalesce(r.saved_amount, 0),
      coalesce(r.color, '#8d1c3d'),
      r.deadline
    from jsonb_to_recordset(p_payload->'savings_goals') as r(
      id text,
      title text,
      target_amount bigint,
      saved_amount bigint,
      color text,
      deadline text
    );
  end if;

  if to_regclass('public.debts') is not null and jsonb_typeof(p_payload->'debts') = 'array' then
    insert into public.debts (
      id, user_id, type, person_name, amount, paid_amount, wallet_id, due_date, note, status
    )
    select
      r.id,
      v_uid,
      r.type,
      r.person_name,
      r.amount,
      least(r.amount, greatest(0, coalesce(r.paid_amount, 0))),
      r.wallet_id,
      r.due_date,
      r.note,
      coalesce(r.status, 'open')
    from jsonb_to_recordset(p_payload->'debts') as r(
      id text,
      type text,
      person_name text,
      amount bigint,
      paid_amount bigint,
      wallet_id text,
      due_date text,
      note text,
      status text
    );
  end if;
end;
$$;

grant execute on function public.delete_wallet_safe(text, text) to authenticated;
grant execute on function public.delete_category_safe(text, text) to authenticated;
grant execute on function public.replace_all_finance_data(jsonb, boolean) to authenticated;
