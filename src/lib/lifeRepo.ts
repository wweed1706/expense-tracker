import type { SupabaseClient } from '@supabase/supabase-js'
import { createEmptyLifeState, DEFAULT_HABITS } from '../data/lifeMockData'
import type {
  DailyMetric,
  FocusSession,
  Habit,
  HabitCategory,
  HabitLog,
  LearningItem,
  LearningKind,
  LearningStatus,
  LifeGoal,
  LifeGoalPillar,
  LifeGoalStatus,
  LifeState,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '../types/life'
import { BATCH_CHUNK_SIZE, chunkArray } from './financeRepo'

// --- Row Interfaces (PostgreSQL snake_case) ---

export interface HabitRow {
  id: string
  user_id: string
  title: string
  category: HabitCategory
  color: string
  target_per_week: number
  archived: boolean
}

export interface HabitLogRow {
  user_id: string
  habit_id: string
  date: string
  value: number
}

export interface DailyMetricRow {
  user_id: string
  date: string
  sleep_hours: number | null
  sleep_quality: number | null
  water_ml: number
  weight_kg: number | null
  workout_minutes: number
  workout_note: string | null
  mood: number | null
  energy: number | null
  journal_title: string | null
  journal_entry: string | null
  gratitude: string | null
  updated_at?: string
}

export interface TaskRow {
  id: string
  user_id: string
  title: string
  priority: TaskPriority
  status: TaskStatus
  due_date: string | null
  focus_minutes: number
  goal_id: string | null
  note: string | null
}

export interface FocusSessionRow {
  id: string
  user_id: string
  task_id: string | null
  title: string
  duration_minutes: number
  date: string
}

export interface LifeGoalRow {
  id: string
  user_id: string
  title: string
  pillar: LifeGoalPillar
  current_value: number
  target_value: number
  unit: string
  deadline: string | null
  color: string
  status: LifeGoalStatus
}

export interface LearningItemRow {
  id: string
  user_id: string
  kind: LearningKind
  title: string
  author_or_source: string | null
  status: LearningStatus
  progress_current: number
  progress_target: number
  unit: string
  study_minutes: number
  rating: number | null
  note: string | null
  color: string
}

// --- Row Mappers ---

export const toHabit = (r: HabitRow): Habit => ({
  id: r.id,
  title: r.title,
  category: r.category,
  color: r.color,
  targetPerWeek: Math.min(7, Math.max(1, Number(r.target_per_week) || 7)),
  archived: Boolean(r.archived),
})

const toHabitRow = (userId: string, h: Habit): HabitRow => ({
  id: h.id,
  user_id: userId,
  title: h.title,
  category: h.category,
  color: h.color,
  target_per_week: Math.min(7, Math.max(1, Math.round(h.targetPerWeek || 7))),
  archived: Boolean(h.archived),
})

export const toHabitLog = (r: HabitLogRow): HabitLog => ({
  habitId: r.habit_id,
  date: r.date,
  value: Math.max(0, Number(r.value) || 0),
})

const toHabitLogRow = (userId: string, l: HabitLog): HabitLogRow => ({
  user_id: userId,
  habit_id: l.habitId,
  date: l.date,
  value: Math.max(0, Math.round(l.value)),
})

export const toDailyMetric = (r: DailyMetricRow): DailyMetric => ({
  date: r.date,
  sleepHours: r.sleep_hours !== null && r.sleep_hours !== undefined ? Number(r.sleep_hours) : undefined,
  sleepQuality:
    r.sleep_quality !== null && r.sleep_quality !== undefined ? Number(r.sleep_quality) : undefined,
  waterMl: Math.max(0, Number(r.water_ml) || 0),
  weightKg: r.weight_kg !== null && r.weight_kg !== undefined ? Number(r.weight_kg) : undefined,
  workoutMinutes: Math.max(0, Number(r.workout_minutes) || 0),
  workoutNote: r.workout_note ?? undefined,
  mood: r.mood !== null && r.mood !== undefined ? Number(r.mood) : undefined,
  energy: r.energy !== null && r.energy !== undefined ? Number(r.energy) : undefined,
  journalTitle: r.journal_title ?? undefined,
  journalEntry: r.journal_entry ?? undefined,
  gratitude: r.gratitude ?? undefined,
})

const toDailyMetricRow = (userId: string, m: DailyMetric): DailyMetricRow => ({
  user_id: userId,
  date: m.date,
  sleep_hours:
    typeof m.sleepHours === 'number' && Number.isFinite(m.sleepHours)
      ? Math.min(24, Math.max(0, Number(m.sleepHours.toFixed(2))))
      : null,
  sleep_quality:
    typeof m.sleepQuality === 'number' && m.sleepQuality >= 1 && m.sleepQuality <= 5
      ? Math.round(m.sleepQuality)
      : null,
  water_ml: Math.min(20000, Math.max(0, Math.round(m.waterMl || 0))),
  weight_kg:
    typeof m.weightKg === 'number' && m.weightKg > 0 && m.weightKg <= 500
      ? Number(m.weightKg.toFixed(2))
      : null,
  workout_minutes: Math.min(1440, Math.max(0, Math.round(m.workoutMinutes || 0))),
  workout_note: m.workoutNote ?? null,
  mood:
    typeof m.mood === 'number' && m.mood >= 1 && m.mood <= 5 ? Math.round(m.mood) : null,
  energy:
    typeof m.energy === 'number' && m.energy >= 1 && m.energy <= 5
      ? Math.round(m.energy)
      : null,
  journal_title: m.journalTitle ?? null,
  journal_entry: m.journalEntry ?? null,
  gratitude: m.gratitude ?? null,
  updated_at: new Date().toISOString(),
})

export const toTask = (r: TaskRow): TaskItem => ({
  id: r.id,
  title: r.title,
  priority: r.priority,
  status: r.status,
  dueDate: r.due_date ?? undefined,
  focusMinutes: Math.max(0, Number(r.focus_minutes) || 0),
  goalId: r.goal_id ?? undefined,
  note: r.note ?? undefined,
})

const toTaskRow = (userId: string, t: TaskItem): TaskRow => ({
  id: t.id,
  user_id: userId,
  title: t.title,
  priority: t.priority,
  status: t.status,
  due_date: t.dueDate ?? null,
  focus_minutes: Math.max(0, Math.round(t.focusMinutes || 0)),
  goal_id: t.goalId ?? null,
  note: t.note ?? null,
})

export const toFocusSession = (r: FocusSessionRow): FocusSession => ({
  id: r.id,
  taskId: r.task_id ?? undefined,
  title: r.title,
  durationMinutes: Math.max(1, Number(r.duration_minutes) || 25),
  date: r.date,
})

const toFocusSessionRow = (userId: string, s: FocusSession): FocusSessionRow => ({
  id: s.id,
  user_id: userId,
  task_id: s.taskId ?? null,
  title: s.title,
  duration_minutes: Math.min(600, Math.max(1, Math.round(s.durationMinutes || 25))),
  date: s.date,
})

export const toLifeGoal = (r: LifeGoalRow): LifeGoal => ({
  id: r.id,
  title: r.title,
  pillar: r.pillar,
  currentValue: Math.max(0, Number(r.current_value) || 0),
  targetValue: Math.max(1, Number(r.target_value) || 100),
  unit: r.unit,
  deadline: r.deadline ?? undefined,
  color: r.color,
  status: r.status,
})

const toLifeGoalRow = (userId: string, g: LifeGoal): LifeGoalRow => ({
  id: g.id,
  user_id: userId,
  title: g.title,
  pillar: g.pillar,
  current_value: Math.max(0, Number(g.currentValue) || 0),
  target_value: Math.max(1, Number(g.targetValue) || 100),
  unit: g.unit || '%',
  deadline: g.deadline ?? null,
  color: g.color,
  status: g.status,
})

export const toLearningItem = (r: LearningItemRow): LearningItem => ({
  id: r.id,
  kind: r.kind,
  title: r.title,
  authorOrSource: r.author_or_source ?? undefined,
  status: r.status,
  progressCurrent: Math.max(0, Number(r.progress_current) || 0),
  progressTarget: Math.max(1, Number(r.progress_target) || 100),
  unit: r.unit,
  studyMinutes: Math.max(0, Number(r.study_minutes) || 0),
  rating: r.rating !== null && r.rating !== undefined ? Number(r.rating) : undefined,
  note: r.note ?? undefined,
  color: r.color,
})

const toLearningItemRow = (userId: string, item: LearningItem): LearningItemRow => ({
  id: item.id,
  user_id: userId,
  kind: item.kind,
  title: item.title,
  author_or_source: item.authorOrSource ?? null,
  status: item.status,
  progress_current: Math.max(0, Math.round(item.progressCurrent || 0)),
  progress_target: Math.max(1, Math.round(item.progressTarget || 100)),
  unit: item.unit || 'trang',
  study_minutes: Math.max(0, Math.round(item.studyMinutes || 0)),
  rating:
    typeof item.rating === 'number' && item.rating >= 1 && item.rating <= 5
      ? Math.round(item.rating)
      : null,
  note: item.note ?? null,
  color: item.color,
})

export function mergeDailyMetric(
  list: DailyMetric[],
  date: string,
  patch: Partial<Omit<DailyMetric, 'date'>>,
): { nextList: DailyMetric[]; merged: DailyMetric } {
  const existing = list.find((m) => m.date === date)
  const base: DailyMetric = existing ?? {
    date,
    waterMl: 0,
    workoutMinutes: 0,
  }
  const merged: DailyMetric = {
    ...base,
    ...patch,
    date,
    waterMl: Math.max(0, Math.round(patch.waterMl ?? base.waterMl)),
    workoutMinutes: Math.max(0, Math.round(patch.workoutMinutes ?? base.workoutMinutes)),
  }

  const nextList = existing
    ? list.map((m) => (m.date === date ? merged : m))
    : [merged, ...list].sort((a, b) => b.date.localeCompare(a.date))

  return { nextList, merged }
}

function isMissingTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false
  return (
    err.code === 'PGRST205' ||
    err.code === '42P01' ||
    Boolean(err.message?.includes('schema cache'))
  )
}

function isMissingRpcError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false
  return (
    err.code === 'PGRST202' ||
    err.code === '42883' ||
    Boolean(err.message?.includes('Could not find the function'))
  )
}

// --- Cloud Load & Row-Level CRUD ---

export async function loadCloudLifeState(
  client: SupabaseClient,
  userId: string,
): Promise<{ state: LifeState | null; schemaReady: boolean; hasAnyRows: boolean }> {
  const [habitsRes, logsRes, metricsRes, tasksRes, focusRes, goalsRes, learningRes] =
    await Promise.all([
      client.from('habits').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      client.from('habit_logs').select('*').eq('user_id', userId).order('date', { ascending: false }).limit(2000),
      client.from('daily_metrics').select('*').eq('user_id', userId).order('date', { ascending: false }).limit(730),
      client.from('tasks').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1000),
      client.from('focus_sessions').select('*').eq('user_id', userId).order('date', { ascending: false }).limit(1000),
      client.from('life_goals').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      client.from('learning_items').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    ])

  const firstErr =
    habitsRes.error ??
    logsRes.error ??
    metricsRes.error ??
    tasksRes.error ??
    focusRes.error ??
    goalsRes.error ??
    learningRes.error

  if (firstErr) {
    if (isMissingTableError(firstErr)) {
      return { state: null, schemaReady: false, hasAnyRows: false }
    }
    throw new Error(firstErr.message)
  }

  const rawHabits = ((habitsRes.data as HabitRow[] | null) ?? []).map(toHabit)
  const habitLogs = ((logsRes.data as HabitLogRow[] | null) ?? []).map(toHabitLog)
  const dailyMetrics = ((metricsRes.data as DailyMetricRow[] | null) ?? []).map(toDailyMetric)
  const tasks = ((tasksRes.data as TaskRow[] | null) ?? []).map(toTask)
  const focusSessions = ((focusRes.data as FocusSessionRow[] | null) ?? []).map(toFocusSession)
  const lifeGoals = ((goalsRes.data as LifeGoalRow[] | null) ?? []).map(toLifeGoal)
  const learningItems = ((learningRes.data as LearningItemRow[] | null) ?? []).map(toLearningItem)

  const hasAnyRows =
    rawHabits.length > 0 ||
    habitLogs.length > 0 ||
    dailyMetrics.length > 0 ||
    tasks.length > 0 ||
    focusSessions.length > 0 ||
    lifeGoals.length > 0 ||
    learningItems.length > 0

  return {
    schemaReady: true,
    hasAnyRows,
    state: {
      habits: rawHabits.length > 0 ? rawHabits : DEFAULT_HABITS.map((h) => ({ ...h })),
      habitLogs,
      dailyMetrics,
      tasks,
      focusSessions,
      lifeGoals,
      learningItems,
    },
  }
}

export async function upsertHabit(client: SupabaseClient, userId: string, habit: Habit) {
  const { error } = await client
    .from('habits')
    .upsert(toHabitRow(userId, habit), { onConflict: 'user_id,id' })
  if (error) throw new Error(error.message)
}

export async function deleteHabitById(client: SupabaseClient, userId: string, habitId: string) {
  const { error: logErr } = await client
    .from('habit_logs')
    .delete()
    .eq('user_id', userId)
    .eq('habit_id', habitId)
  if (logErr) throw new Error(logErr.message)

  const { error } = await client
    .from('habits')
    .delete()
    .eq('user_id', userId)
    .eq('id', habitId)
  if (error) throw new Error(error.message)
}

export async function setHabitLogInDb(
  client: SupabaseClient,
  userId: string,
  habitId: string,
  date: string,
  completed: boolean,
) {
  if (completed) {
    const { error } = await client
      .from('habit_logs')
      .upsert(
        { user_id: userId, habit_id: habitId, date, value: 1 },
        { onConflict: 'user_id,habit_id,date' },
      )
    if (error) throw new Error(error.message)
  } else {
    const { error } = await client
      .from('habit_logs')
      .delete()
      .eq('user_id', userId)
      .eq('habit_id', habitId)
      .eq('date', date)
    if (error) throw new Error(error.message)
  }
}

export async function upsertDailyMetric(
  client: SupabaseClient,
  userId: string,
  metric: DailyMetric,
) {
  const { error } = await client
    .from('daily_metrics')
    .upsert(toDailyMetricRow(userId, metric), { onConflict: 'user_id,date' })
  if (error) throw new Error(error.message)
}

export async function upsertTask(client: SupabaseClient, userId: string, task: TaskItem) {
  const { error } = await client
    .from('tasks')
    .upsert(toTaskRow(userId, task), { onConflict: 'user_id,id' })
  if (error) throw new Error(error.message)
}

export async function deleteTaskById(client: SupabaseClient, userId: string, id: string) {
  const { error } = await client
    .from('tasks')
    .delete()
    .eq('user_id', userId)
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function upsertFocusSession(
  client: SupabaseClient,
  userId: string,
  session: FocusSession,
) {
  const { error } = await client
    .from('focus_sessions')
    .upsert(toFocusSessionRow(userId, session), { onConflict: 'user_id,id' })
  if (error) throw new Error(error.message)
}

export async function upsertLifeGoal(
  client: SupabaseClient,
  userId: string,
  goal: LifeGoal,
) {
  const { error } = await client
    .from('life_goals')
    .upsert(toLifeGoalRow(userId, goal), { onConflict: 'user_id,id' })
  if (error) throw new Error(error.message)
}

export async function deleteLifeGoalById(
  client: SupabaseClient,
  userId: string,
  id: string,
) {
  const { error } = await client
    .from('life_goals')
    .delete()
    .eq('user_id', userId)
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function upsertLearningItem(
  client: SupabaseClient,
  userId: string,
  item: LearningItem,
) {
  const { error } = await client
    .from('learning_items')
    .upsert(toLearningItemRow(userId, item), { onConflict: 'user_id,id' })
  if (error) throw new Error(error.message)
}

export async function deleteLearningItemById(
  client: SupabaseClient,
  userId: string,
  id: string,
) {
  const { error } = await client
    .from('learning_items')
    .delete()
    .eq('user_id', userId)
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function replaceAllLifeData(
  client: SupabaseClient,
  userId: string,
  nextState: LifeState,
) {
  const habitRows = nextState.habits.map((h) => toHabitRow(userId, h))
  const logRows = nextState.habitLogs.map((l) => toHabitLogRow(userId, l))
  const metricRows = nextState.dailyMetrics.map((m) => toDailyMetricRow(userId, m))
  const taskRows = nextState.tasks.map((t) => toTaskRow(userId, t))
  const focusRows = nextState.focusSessions.map((f) => toFocusSessionRow(userId, f))
  const goalRows = nextState.lifeGoals.map((g) => toLifeGoalRow(userId, g))
  const learningRows = nextState.learningItems.map((i) => toLearningItemRow(userId, i))

  const { error: rpcErr } = await client.rpc('replace_all_life_data', {
    p_payload: {
      habits: habitRows,
      habit_logs: logRows,
      daily_metrics: metricRows,
      tasks: taskRows,
      focus_sessions: focusRows,
      life_goals: goalRows,
      learning_items: learningRows,
    },
  })

  if (!rpcErr) return
  if (isMissingTableError(rpcErr)) return
  if (!isMissingRpcError(rpcErr)) {
    throw new Error(rpcErr.message)
  }

  // Fallback non-destructive upsert when RPC function isn't installed yet
  if (habitRows.length > 0) {
    const { error } = await client.from('habits').upsert(habitRows, { onConflict: 'user_id,id' })
    if (error && !isMissingTableError(error)) throw new Error(error.message)
  }
  for (const chunk of chunkArray(logRows, BATCH_CHUNK_SIZE)) {
    const { error } = await client
      .from('habit_logs')
      .upsert(chunk, { onConflict: 'user_id,habit_id,date' })
    if (error && !isMissingTableError(error)) throw new Error(error.message)
  }
  for (const chunk of chunkArray(metricRows, BATCH_CHUNK_SIZE)) {
    const { error } = await client
      .from('daily_metrics')
      .upsert(chunk, { onConflict: 'user_id,date' })
    if (error && !isMissingTableError(error)) throw new Error(error.message)
  }
  if (goalRows.length > 0) {
    const { error } = await client.from('life_goals').upsert(goalRows, { onConflict: 'user_id,id' })
    if (error && !isMissingTableError(error)) throw new Error(error.message)
  }
  if (taskRows.length > 0) {
    const { error } = await client.from('tasks').upsert(taskRows, { onConflict: 'user_id,id' })
    if (error && !isMissingTableError(error)) throw new Error(error.message)
  }
  if (focusRows.length > 0) {
    const { error } = await client
      .from('focus_sessions')
      .upsert(focusRows, { onConflict: 'user_id,id' })
    if (error && !isMissingTableError(error)) throw new Error(error.message)
  }
  if (learningRows.length > 0) {
    const { error } = await client
      .from('learning_items')
      .upsert(learningRows, { onConflict: 'user_id,id' })
    if (error && !isMissingTableError(error)) throw new Error(error.message)
  }
}

// LocalStorage mirror helpers so LifeFlow works seamlessly even before SQL v5 is run
const STORAGE_PREFIX = 'lifeflow:v5:'

export function readLocalLifeCache(userId: string): LifeState | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<LifeState>
    if (!parsed || typeof parsed !== 'object') return null
    const base = createEmptyLifeState()
    return {
      habits: Array.isArray(parsed.habits) && parsed.habits.length > 0 ? parsed.habits : base.habits,
      habitLogs: Array.isArray(parsed.habitLogs) ? parsed.habitLogs : [],
      dailyMetrics: Array.isArray(parsed.dailyMetrics) ? parsed.dailyMetrics : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      focusSessions: Array.isArray(parsed.focusSessions) ? parsed.focusSessions : [],
      lifeGoals: Array.isArray(parsed.lifeGoals) ? parsed.lifeGoals : [],
      learningItems: Array.isArray(parsed.learningItems) ? parsed.learningItems : [],
    }
  } catch {
    return null
  }
}

export function writeLocalLifeCache(userId: string, state: LifeState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors
  }
}
