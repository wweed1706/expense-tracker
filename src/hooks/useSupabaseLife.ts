import type { RealtimePostgresChangesPayload, User } from '@supabase/supabase-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createEmptyLifeState } from '../data/lifeMockData'
import {
  deleteHabitById,
  deleteLearningItemById,
  deleteLifeGoalById,
  deleteTaskById,
  loadCloudLifeState,
  mergeDailyMetric,
  readLocalLifeCache,
  replaceAllLifeData,
  setHabitLogInDb,
  toDailyMetric,
  toFocusSession,
  toHabit,
  toHabitLog,
  toLearningItem,
  toLifeGoal,
  toTask,
  upsertDailyMetric,
  upsertFocusSession,
  upsertHabit,
  upsertLearningItem,
  upsertLifeGoal,
  upsertTask,
  writeLocalLifeCache,
  type DailyMetricRow,
  type FocusSessionRow,
  type HabitLogRow,
  type HabitRow,
  type LearningItemRow,
  type LifeGoalRow,
  type TaskRow,
} from '../lib/lifeRepo'
import { supabase } from '../lib/supabase'
import type {
  DailyMetric,
  FocusSession,
  Habit,
  LearningItem,
  LifeGoal,
  LifeState,
  TaskItem,
} from '../types/life'

function upsertById<T extends { id: string }>(
  items: T[],
  incoming: T,
  prepend = true,
): T[] {
  const idx = items.findIndex((i) => i.id === incoming.id)
  if (idx !== -1) {
    const copy = items.slice()
    copy[idx] = incoming
    return copy
  }
  return prepend ? [incoming, ...items] : [...items, incoming]
}

export function applyLifeRealtimePayload(
  prev: LifeState,
  table: string,
  payload: Pick<
    RealtimePostgresChangesPayload<Record<string, unknown>>,
    'eventType' | 'new' | 'old'
  >,
): LifeState | null {
  const { eventType } = payload
  const newRow = payload.new as Record<string, unknown> | undefined
  const oldRow = payload.old as Record<string, unknown> | undefined

  if (eventType === 'DELETE') {
    if (table === 'habit_logs') {
      const hId = typeof oldRow?.habit_id === 'string' ? oldRow.habit_id : null
      const dt = typeof oldRow?.date === 'string' ? oldRow.date : null
      if (!hId || !dt) return null
      return {
        ...prev,
        habitLogs: prev.habitLogs.filter((l) => !(l.habitId === hId && l.date === dt)),
      }
    }
    if (table === 'daily_metrics') {
      const dt = typeof oldRow?.date === 'string' ? oldRow.date : null
      if (!dt) return null
      return {
        ...prev,
        dailyMetrics: prev.dailyMetrics.filter((m) => m.date !== dt),
      }
    }

    const deletedId = typeof oldRow?.id === 'string' ? oldRow.id : null
    if (!deletedId) return null

    switch (table) {
      case 'habits':
        return { ...prev, habits: prev.habits.filter((h) => h.id !== deletedId) }
      case 'tasks':
        return { ...prev, tasks: prev.tasks.filter((t) => t.id !== deletedId) }
      case 'focus_sessions':
        return {
          ...prev,
          focusSessions: prev.focusSessions.filter((s) => s.id !== deletedId),
        }
      case 'life_goals':
        return { ...prev, lifeGoals: prev.lifeGoals.filter((g) => g.id !== deletedId) }
      case 'learning_items':
        return {
          ...prev,
          learningItems: prev.learningItems.filter((i) => i.id !== deletedId),
        }
      default:
        return prev
    }
  }

  if (!newRow || Object.keys(newRow).length === 0) return null

  switch (table) {
    case 'habits':
      return {
        ...prev,
        habits: upsertById(prev.habits, toHabit(newRow as unknown as HabitRow), false),
      }
    case 'habit_logs': {
      const incoming = toHabitLog(newRow as unknown as HabitLogRow)
      const filtered = prev.habitLogs.filter(
        (l) => !(l.habitId === incoming.habitId && l.date === incoming.date),
      )
      return {
        ...prev,
        habitLogs: incoming.value > 0 ? [incoming, ...filtered] : filtered,
      }
    }
    case 'daily_metrics': {
      const incoming = toDailyMetric(newRow as unknown as DailyMetricRow)
      const idx = prev.dailyMetrics.findIndex((m) => m.date === incoming.date)
      const nextMetrics =
        idx !== -1
          ? prev.dailyMetrics.map((m, i) => (i === idx ? incoming : m))
          : [incoming, ...prev.dailyMetrics].sort((a, b) => b.date.localeCompare(a.date))
      return { ...prev, dailyMetrics: nextMetrics }
    }
    case 'tasks':
      return {
        ...prev,
        tasks: upsertById(prev.tasks, toTask(newRow as unknown as TaskRow), true),
      }
    case 'focus_sessions':
      return {
        ...prev,
        focusSessions: upsertById(
          prev.focusSessions,
          toFocusSession(newRow as unknown as FocusSessionRow),
          true,
        ),
      }
    case 'life_goals':
      return {
        ...prev,
        lifeGoals: upsertById(
          prev.lifeGoals,
          toLifeGoal(newRow as unknown as LifeGoalRow),
          true,
        ),
      }
    case 'learning_items':
      return {
        ...prev,
        learningItems: upsertById(
          prev.learningItems,
          toLearningItem(newRow as unknown as LearningItemRow),
          true,
        ),
      }
    default:
      return prev
  }
}

const EMPTY_LIFE_STATE: LifeState = createEmptyLifeState()

export function useSupabaseLife(user: User | null) {
  const [lifeState, setLifeState] = useState<LifeState>(createEmptyLifeState)
  const [lifeSchemaReady, setLifeSchemaReady] = useState<boolean>(true)
  const [lifeReady, setLifeReady] = useState<boolean>(false)

  const stateRef = useRef<LifeState>(lifeState)
  const userRef = useRef<User | null>(user)
  const schemaReadyRef = useRef<boolean>(true)
  const pendingQueueRef = useRef<Array<() => Promise<void>>>([])
  const processingRef = useRef(false)
  const lastLocalMutationAtRef = useRef(0)

  useEffect(() => {
    userRef.current = user
  }, [user])

  useEffect(() => {
    stateRef.current = lifeState
  }, [lifeState])

  const commitLocal = useCallback((updater: (prev: LifeState) => LifeState) => {
    setLifeState((prev) => {
      const next = updater(prev)
      stateRef.current = next
      if (userRef.current) {
        writeLocalLifeCache(userRef.current.id, next)
      }
      return next
    })
  }, [])

  const flushQueue = useCallback(async () => {
    if (processingRef.current || !schemaReadyRef.current) return
    if (pendingQueueRef.current.length === 0) return

    processingRef.current = true
    try {
      while (pendingQueueRef.current.length > 0) {
        const op = pendingQueueRef.current[0]
        if (!op) break
        lastLocalMutationAtRef.current = Date.now()
        await op()
        lastLocalMutationAtRef.current = Date.now()
        pendingQueueRef.current.shift()
      }
    } catch {
      // Keep failed mutation at head of queue; localStorage mirror already holds latest state
    } finally {
      processingRef.current = false
    }
  }, [])

  const enqueueMutation = useCallback(
    (op: () => Promise<void>, replaceQueue = false) => {
      if (!supabase || !userRef.current || !schemaReadyRef.current) return
      lastLocalMutationAtRef.current = Date.now()
      if (replaceQueue) {
        pendingQueueRef.current = [op]
      } else {
        pendingQueueRef.current.push(op)
      }
      void flushQueue()
    },
    [flushQueue],
  )

  const reloadLifeFromCloud = useCallback(async (activeUser: User) => {
    const cached = readLocalLifeCache(activeUser.id)
    if (cached) {
      setLifeState(cached)
      stateRef.current = cached
    }

    if (!supabase) {
      setLifeReady(true)
      return
    }

    try {
      const res = await loadCloudLifeState(supabase, activeUser.id)
      if (userRef.current?.id !== activeUser.id) return

      schemaReadyRef.current = res.schemaReady
      setLifeSchemaReady(res.schemaReady)

      if (!res.schemaReady) {
        if (!cached) {
          const empty = createEmptyLifeState()
          setLifeState(empty)
          stateRef.current = empty
          writeLocalLifeCache(activeUser.id, empty)
        }
        setLifeReady(true)
        return
      }

      if (res.state) {
        // If Supabase tables were just created (empty) and user already tracked data locally, upload it!
        if (!res.hasAnyRows && cached) {
          await replaceAllLifeData(supabase, activeUser.id, cached)
          setLifeState(cached)
          stateRef.current = cached
        } else {
          setLifeState(res.state)
          stateRef.current = res.state
          writeLocalLifeCache(activeUser.id, res.state)
        }
      }
      setLifeReady(true)
    } catch {
      setLifeReady(true)
    }
  }, [])

  useEffect(() => {
    if (!user) {
      pendingQueueRef.current = []
      stateRef.current = EMPTY_LIFE_STATE
      return
    }
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void reloadLifeFromCloud(user)
      }
    })
    return () => {
      cancelled = true
    }
  }, [user, reloadLifeFromCloud])

  useEffect(() => {
    const onOnline = () => {
      if (pendingQueueRef.current.length > 0 && userRef.current && schemaReadyRef.current) {
        void flushQueue()
      }
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [flushQueue])

  // Realtime live multi-device sync for Life OS tables
  useEffect(() => {
    if (!supabase || !user || !lifeSchemaReady) return

    const client = supabase
    const userId = user.id
    const tables = [
      'habits',
      'habit_logs',
      'daily_metrics',
      'tasks',
      'focus_sessions',
      'life_goals',
      'learning_items',
    ]

    let channel = client.channel(`lifeflow-realtime-${userId}`)
    for (const table of tables) {
      channel = channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (Date.now() - lastLocalMutationAtRef.current < 800) return
          if (processingRef.current || pendingQueueRef.current.length > 0) return

          const patched = applyLifeRealtimePayload(stateRef.current, table, payload)
          if (patched) {
            stateRef.current = patched
            setLifeState(patched)
            writeLocalLifeCache(userId, patched)
          } else {
            void reloadLifeFromCloud(user)
          }
        },
      )
    }

    channel.subscribe()
    return () => {
      void client.removeChannel(channel)
    }
  }, [user, lifeSchemaReady, reloadLifeFromCloud])

  // --- Action Handlers (1-tap Optimistic UI + Cloud Queue) ---

  const saveHabit = useCallback(
    (habit: Habit, isEdit: boolean) => {
      commitLocal((prev) => ({
        ...prev,
        habits: isEdit
          ? prev.habits.map((h) => (h.id === habit.id ? habit : h))
          : [...prev.habits, habit],
      }))
      const u = userRef.current
      if (supabase && u) {
        enqueueMutation(() => upsertHabit(supabase!, u.id, habit))
      }
    },
    [commitLocal, enqueueMutation],
  )

  const removeHabit = useCallback(
    (habitId: string) => {
      commitLocal((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
        habitLogs: prev.habitLogs.filter((l) => l.habitId !== habitId),
      }))
      const u = userRef.current
      if (supabase && u) {
        enqueueMutation(() => deleteHabitById(supabase!, u.id, habitId))
      }
    },
    [commitLocal, enqueueMutation],
  )

  const toggleHabitDate = useCallback(
    (habitId: string, date: string) => {
      const alreadyDone = stateRef.current.habitLogs.some(
        (l) => l.habitId === habitId && l.date === date && l.value > 0,
      )
      const nextDone = !alreadyDone

      commitLocal((prev) => {
        const without = prev.habitLogs.filter(
          (l) => !(l.habitId === habitId && l.date === date),
        )
        return {
          ...prev,
          habitLogs: nextDone ? [{ habitId, date, value: 1 }, ...without] : without,
        }
      })

      const u = userRef.current
      if (supabase && u) {
        enqueueMutation(() => setHabitLogInDb(supabase!, u.id, habitId, date, nextDone))
      }
    },
    [commitLocal, enqueueMutation],
  )

  const patchDailyMetric = useCallback(
    (date: string, patch: Partial<Omit<DailyMetric, 'date'>>) => {
      let mergedRow: DailyMetric | null = null
      commitLocal((prev) => {
        const { nextList, merged } = mergeDailyMetric(prev.dailyMetrics, date, patch)
        mergedRow = merged
        return { ...prev, dailyMetrics: nextList }
      })

      const u = userRef.current
      if (supabase && u && mergedRow) {
        const toSave = mergedRow
        enqueueMutation(() => upsertDailyMetric(supabase!, u.id, toSave))
      }
    },
    [commitLocal, enqueueMutation],
  )

  const saveTask = useCallback(
    (task: TaskItem, isEdit: boolean) => {
      commitLocal((prev) => ({
        ...prev,
        tasks: isEdit
          ? prev.tasks.map((t) => (t.id === task.id ? task : t))
          : [task, ...prev.tasks],
      }))
      const u = userRef.current
      if (supabase && u) {
        enqueueMutation(() => upsertTask(supabase!, u.id, task))
      }
    },
    [commitLocal, enqueueMutation],
  )

  const toggleTaskDone = useCallback(
    (taskId: string) => {
      const target = stateRef.current.tasks.find((t) => t.id === taskId)
      if (!target) return
      const updated: TaskItem = {
        ...target,
        status: target.status === 'done' ? 'todo' : 'done',
      }
      saveTask(updated, true)
    },
    [saveTask],
  )

  const removeTask = useCallback(
    (taskId: string) => {
      commitLocal((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }))
      const u = userRef.current
      if (supabase && u) {
        enqueueMutation(() => deleteTaskById(supabase!, u.id, taskId))
      }
    },
    [commitLocal, enqueueMutation],
  )

  const recordFocusSession = useCallback(
    (session: FocusSession) => {
      let updatedTask: TaskItem | null = null
      commitLocal((prev) => {
        const nextTasks = prev.tasks.map((t) => {
          if (session.taskId && t.id === session.taskId) {
            updatedTask = {
              ...t,
              focusMinutes: t.focusMinutes + session.durationMinutes,
            }
            return updatedTask
          }
          return t
        })
        return {
          ...prev,
          tasks: nextTasks,
          focusSessions: [session, ...prev.focusSessions],
        }
      })

      const u = userRef.current
      if (supabase && u) {
        enqueueMutation(() => upsertFocusSession(supabase!, u.id, session))
        if (updatedTask) {
          const taskToSave = updatedTask
          enqueueMutation(() => upsertTask(supabase!, u.id, taskToSave))
        }
      }
    },
    [commitLocal, enqueueMutation],
  )

  const saveLifeGoal = useCallback(
    (goal: LifeGoal, isEdit: boolean) => {
      commitLocal((prev) => ({
        ...prev,
        lifeGoals: isEdit
          ? prev.lifeGoals.map((g) => (g.id === goal.id ? goal : g))
          : [goal, ...prev.lifeGoals],
      }))
      const u = userRef.current
      if (supabase && u) {
        enqueueMutation(() => upsertLifeGoal(supabase!, u.id, goal))
      }
    },
    [commitLocal, enqueueMutation],
  )

  const removeLifeGoal = useCallback(
    (goalId: string) => {
      commitLocal((prev) => ({
        ...prev,
        lifeGoals: prev.lifeGoals.filter((g) => g.id !== goalId),
      }))
      const u = userRef.current
      if (supabase && u) {
        enqueueMutation(() => deleteLifeGoalById(supabase!, u.id, goalId))
      }
    },
    [commitLocal, enqueueMutation],
  )

  const saveLearningItem = useCallback(
    (item: LearningItem, isEdit: boolean) => {
      commitLocal((prev) => ({
        ...prev,
        learningItems: isEdit
          ? prev.learningItems.map((i) => (i.id === item.id ? item : i))
          : [item, ...prev.learningItems],
      }))
      const u = userRef.current
      if (supabase && u) {
        enqueueMutation(() => upsertLearningItem(supabase!, u.id, item))
      }
    },
    [commitLocal, enqueueMutation],
  )

  const removeLearningItem = useCallback(
    (id: string) => {
      commitLocal((prev) => ({
        ...prev,
        learningItems: prev.learningItems.filter((i) => i.id !== id),
      }))
      const u = userRef.current
      if (supabase && u) {
        enqueueMutation(() => deleteLearningItemById(supabase!, u.id, id))
      }
    },
    [commitLocal, enqueueMutation],
  )

  const replaceLifeData = useCallback(
    (nextState: LifeState) => {
      setLifeState(nextState)
      stateRef.current = nextState
      const u = userRef.current
      if (u) {
        writeLocalLifeCache(u.id, nextState)
      }
      if (supabase && u && schemaReadyRef.current) {
        enqueueMutation(() => replaceAllLifeData(supabase!, u.id, nextState), true)
      }
    },
    [enqueueMutation],
  )

  return {
    lifeState: user ? lifeState : EMPTY_LIFE_STATE,
    lifeReady: Boolean(user) && lifeReady,
    lifeSchemaReady,
    saveHabit,
    removeHabit,
    toggleHabitDate,
    patchDailyMetric,
    saveTask,
    toggleTaskDone,
    removeTask,
    recordFocusSession,
    saveLifeGoal,
    removeLifeGoal,
    saveLearningItem,
    removeLearningItem,
    replaceLifeData,
    reloadLifeFromCloud: () => (user ? reloadLifeFromCloud(user) : Promise.resolve()),
  }
}
