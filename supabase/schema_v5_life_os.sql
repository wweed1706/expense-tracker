-- LifeFlow v5: Personal Self-Tracking & Life OS Schema (Supabase PostgreSQL + RLS + Realtime + Atomic RPC)
-- Run this SQL once in your Supabase project's SQL Editor (idempotent & safe to re-run).

-- ============================================================================
-- 1. Habits & Daily Habit Check-in Logs
-- ============================================================================

create table if not exists public.habits (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  category text not null default 'discipline',
  color text not null default '#8d1c3d',
  target_per_week smallint not null default 7 check (target_per_week between 1 and 7),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.habit_logs (
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_id text not null,
  date text not null check (date ~ '^\d{4}-\d{2}-\d{2}$'),
  value integer not null default 1 check (value >= 0),
  created_at timestamptz not null default now(),
  primary key (user_id, habit_id, date)
);

create index if not exists idx_habit_logs_user_date
  on public.habit_logs (user_id, date desc);

-- ============================================================================
-- 2. Consolidated Daily Biometrics & Reflection Metrics (1 row per user per date)
-- ============================================================================

create table if not exists public.daily_metrics (
  user_id uuid not null references auth.users (id) on delete cascade,
  date text not null check (date ~ '^\d{4}-\d{2}-\d{2}$'),
  sleep_hours numeric(4, 2) check (sleep_hours is null or (sleep_hours >= 0 and sleep_hours <= 24)),
  sleep_quality smallint check (sleep_quality is null or (sleep_quality between 1 and 5)),
  water_ml integer not null default 0 check (water_ml >= 0 and water_ml <= 20000),
  weight_kg numeric(5, 2) check (weight_kg is null or (weight_kg > 0 and weight_kg <= 500)),
  workout_minutes integer not null default 0 check (workout_minutes >= 0 and workout_minutes <= 1440),
  workout_note text,
  mood smallint check (mood is null or (mood between 1 and 5)),
  energy smallint check (energy is null or (energy between 1 and 5)),
  journal_title text,
  journal_entry text,
  gratitude text,
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create index if not exists idx_daily_metrics_user_date
  on public.daily_metrics (user_id, date desc);

-- ============================================================================
-- 3. Life Goals (OKRs), Daily Tasks & Focus / Pomodoro Sessions
-- ============================================================================

create table if not exists public.life_goals (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  pillar text not null default 'personal' check (pillar in ('health', 'career', 'learning', 'finance', 'personal')),
  current_value numeric(12, 2) not null default 0 check (current_value >= 0),
  target_value numeric(12, 2) not null default 100 check (target_value > 0),
  unit text not null default '%',
  deadline text,
  color text not null default '#8d1c3d',
  status text not null default 'active' check (status in ('active', 'completed')),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.tasks (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'todo' check (status in ('todo', 'done')),
  due_date text,
  focus_minutes integer not null default 0 check (focus_minutes >= 0),
  goal_id text,
  note text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists idx_tasks_user_status_due
  on public.tasks (user_id, status, due_date);

create table if not exists public.focus_sessions (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id text,
  title text not null,
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 600),
  date text not null check (date ~ '^\d{4}-\d{2}-\d{2}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists idx_focus_sessions_user_date
  on public.focus_sessions (user_id, date desc);

-- ============================================================================
-- 4. Learning, Books & Skill Mastery
-- ============================================================================

create table if not exists public.learning_items (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'book' check (kind in ('book', 'course', 'skill')),
  title text not null,
  author_or_source text,
  status text not null default 'active' check (status in ('active', 'completed', 'wishlist')),
  progress_current integer not null default 0 check (progress_current >= 0),
  progress_target integer not null default 100 check (progress_target > 0),
  unit text not null default 'trang',
  study_minutes integer not null default 0 check (study_minutes >= 0),
  rating smallint check (rating is null or (rating between 1 and 5)),
  note text,
  color text not null default '#8d1c3d',
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists idx_learning_user_status
  on public.learning_items (user_id, status);

-- ============================================================================
-- 5. Row Level Security with Postgres initPlan Optimization ((select auth.uid()))
-- ============================================================================

alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.daily_metrics enable row level security;
alter table public.life_goals enable row level security;
alter table public.tasks enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.learning_items enable row level security;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'habits',
    'habit_logs',
    'daily_metrics',
    'life_goals',
    'tasks',
    'focus_sessions',
    'learning_items'
  ]
  loop
    execute format('drop policy if exists "%I_select_own" on public.%I', tbl, tbl);
    execute format(
      'create policy "%I_select_own" on public.%I for select to authenticated using ((select auth.uid()) = user_id)',
      tbl, tbl
    );

    execute format('drop policy if exists "%I_insert_own" on public.%I', tbl, tbl);
    execute format(
      'create policy "%I_insert_own" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)',
      tbl, tbl
    );

    execute format('drop policy if exists "%I_update_own" on public.%I', tbl, tbl);
    execute format(
      'create policy "%I_update_own" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      tbl, tbl
    );

    execute format('drop policy if exists "%I_delete_own" on public.%I', tbl, tbl);
    execute format(
      'create policy "%I_delete_own" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)',
      tbl, tbl
    );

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

-- ============================================================================
-- 6. Atomic Transactional RPC for Full Life OS Backup Restore / Sample Data
-- ============================================================================

create or replace function public.replace_all_life_data(
  p_payload jsonb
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

  delete from public.habit_logs where user_id = v_uid;
  delete from public.habits where user_id = v_uid;
  delete from public.daily_metrics where user_id = v_uid;
  delete from public.focus_sessions where user_id = v_uid;
  delete from public.tasks where user_id = v_uid;
  delete from public.life_goals where user_id = v_uid;
  delete from public.learning_items where user_id = v_uid;

  if jsonb_typeof(p_payload->'habits') = 'array' then
    insert into public.habits (id, user_id, title, category, color, target_per_week, archived)
    select
      r.id,
      v_uid,
      r.title,
      coalesce(r.category, 'discipline'),
      coalesce(r.color, '#8d1c3d'),
      least(7, greatest(1, coalesce(r.target_per_week, 7))),
      coalesce(r.archived, false)
    from jsonb_to_recordset(p_payload->'habits') as r(
      id text,
      title text,
      category text,
      color text,
      target_per_week smallint,
      archived boolean
    );
  end if;

  if jsonb_typeof(p_payload->'habit_logs') = 'array' then
    insert into public.habit_logs (user_id, habit_id, date, value)
    select
      v_uid,
      r.habit_id,
      r.date,
      greatest(0, coalesce(r.value, 1))
    from jsonb_to_recordset(p_payload->'habit_logs') as r(
      habit_id text,
      date text,
      value integer
    );
  end if;

  if jsonb_typeof(p_payload->'daily_metrics') = 'array' then
    insert into public.daily_metrics (
      user_id, date, sleep_hours, sleep_quality, water_ml, weight_kg,
      workout_minutes, workout_note, mood, energy, journal_title, journal_entry, gratitude, updated_at
    )
    select
      v_uid,
      r.date,
      r.sleep_hours,
      r.sleep_quality,
      greatest(0, coalesce(r.water_ml, 0)),
      r.weight_kg,
      greatest(0, coalesce(r.workout_minutes, 0)),
      r.workout_note,
      r.mood,
      r.energy,
      r.journal_title,
      r.journal_entry,
      r.gratitude,
      now()
    from jsonb_to_recordset(p_payload->'daily_metrics') as r(
      date text,
      sleep_hours numeric,
      sleep_quality smallint,
      water_ml integer,
      weight_kg numeric,
      workout_minutes integer,
      workout_note text,
      mood smallint,
      energy smallint,
      journal_title text,
      journal_entry text,
      gratitude text
    );
  end if;

  if jsonb_typeof(p_payload->'life_goals') = 'array' then
    insert into public.life_goals (
      id, user_id, title, pillar, current_value, target_value, unit, deadline, color, status
    )
    select
      r.id,
      v_uid,
      r.title,
      coalesce(r.pillar, 'personal'),
      greatest(0, coalesce(r.current_value, 0)),
      greatest(1, coalesce(r.target_value, 100)),
      coalesce(r.unit, '%'),
      r.deadline,
      coalesce(r.color, '#8d1c3d'),
      coalesce(r.status, 'active')
    from jsonb_to_recordset(p_payload->'life_goals') as r(
      id text,
      title text,
      pillar text,
      current_value numeric,
      target_value numeric,
      unit text,
      deadline text,
      color text,
      status text
    );
  end if;

  if jsonb_typeof(p_payload->'tasks') = 'array' then
    insert into public.tasks (
      id, user_id, title, priority, status, due_date, focus_minutes, goal_id, note
    )
    select
      r.id,
      v_uid,
      r.title,
      coalesce(r.priority, 'medium'),
      coalesce(r.status, 'todo'),
      r.due_date,
      greatest(0, coalesce(r.focus_minutes, 0)),
      r.goal_id,
      r.note
    from jsonb_to_recordset(p_payload->'tasks') as r(
      id text,
      title text,
      priority text,
      status text,
      due_date text,
      focus_minutes integer,
      goal_id text,
      note text
    );
  end if;

  if jsonb_typeof(p_payload->'focus_sessions') = 'array' then
    insert into public.focus_sessions (id, user_id, task_id, title, duration_minutes, date)
    select
      r.id,
      v_uid,
      r.task_id,
      r.title,
      least(600, greatest(1, coalesce(r.duration_minutes, 25))),
      r.date
    from jsonb_to_recordset(p_payload->'focus_sessions') as r(
      id text,
      task_id text,
      title text,
      duration_minutes integer,
      date text
    );
  end if;

  if jsonb_typeof(p_payload->'learning_items') = 'array' then
    insert into public.learning_items (
      id, user_id, kind, title, author_or_source, status, progress_current,
      progress_target, unit, study_minutes, rating, note, color, updated_at
    )
    select
      r.id,
      v_uid,
      coalesce(r.kind, 'book'),
      r.title,
      r.author_or_source,
      coalesce(r.status, 'active'),
      greatest(0, coalesce(r.progress_current, 0)),
      greatest(1, coalesce(r.progress_target, 100)),
      coalesce(r.unit, 'trang'),
      greatest(0, coalesce(r.study_minutes, 0)),
      r.rating,
      r.note,
      coalesce(r.color, '#8d1c3d'),
      now()
    from jsonb_to_recordset(p_payload->'learning_items') as r(
      id text,
      kind text,
      title text,
      author_or_source text,
      status text,
      progress_current integer,
      progress_target integer,
      unit text,
      study_minutes integer,
      rating smallint,
      note text,
      color text
    );
  end if;
end;
$$;

grant execute on function public.replace_all_life_data(jsonb) to authenticated;
