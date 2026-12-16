import type { RealtimePostgresChangesPayload, User } from '@supabase/supabase-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_CATEGORY_BUDGETS, DEFAULT_MONTHLY_BUDGET } from '../data/mockData'
import {
  clearUserTransactions,
  createEmptyFinanceState,
  deleteCategoryById,
  deleteDebtById,
  deleteRecurringById,
  deleteSavingsGoalById,
  deleteTransactionById,
  deleteWalletById,
  loadOrMigrateFinance,
  reassignWalletInState,
  replaceAllUserData,
  toCategory,
  toDebt,
  toGoal,
  toRecurring,
  toTransaction,
  toWallet,
  upsertCategory,
  upsertDebt,
  upsertRecurringItem,
  upsertSavingsGoal,
  upsertTransaction,
  upsertTransactionsBatch,
  upsertUserSettings,
  upsertWallet,
  type CategoryRow,
  type DebtRow,
  type FinanceState,
  type RecurringRow,
  type SavingsGoalRow,
  type TransactionRow,
  type UserSettingsRow,
  type WalletRow,
} from '../lib/financeRepo'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  ACTIVITY_THROTTLE_MS,
  LAST_ACTIVITY_STORAGE_KEY,
  clearLastActivity,
  getRemainingSessionMs,
  isSessionExpired,
  readLastActivity,
  writeLastActivity,
} from '../utils/sessionTimeout'
import type {
  CategoryId,
  CategoryMeta,
  DebtItem,
  RecurringItem,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../types/transaction'

export type { FinanceState }
export type CloudSyncStatus = 'loading' | 'saving' | 'saved' | 'error'

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes('invalid login credentials')) {
    return 'Email hoặc mật khẩu không chính xác.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Tài khoản chưa xác nhận email. Vui lòng kiểm tra hộp thư của bạn.'
  }
  if (lower.includes('user already registered')) {
    return 'Email này đã được đăng ký. Hãy chuyển sang tab Đăng nhập.'
  }
  if (lower.includes('password should be at least')) {
    return 'Mật khẩu phải có ít nhất 6 ký tự.'
  }
  if (lower.includes('unable to validate email address')) {
    return 'Địa chỉ email không hợp lệ.'
  }
  if (lower.includes('rate limit')) {
    return 'Bạn thao tác quá nhanh. Vui lòng đợi một lát rồi thử lại.'
  }
  return message
}

function upsertById<T extends { id: string }>(
  items: T[],
  incoming: T,
  prependOnInsert = true,
): T[] {
  const idx = items.findIndex((item) => item.id === incoming.id)
  if (idx !== -1) {
    const copy = items.slice()
    copy[idx] = incoming
    return copy
  }
  return prependOnInsert ? [incoming, ...items] : [...items, incoming]
}

/**
 * Applies an incremental row-level Supabase Realtime payload directly to FinanceState.
 * Returns `null` when a full fallback refresh is required (e.g. DELETE without primary key).
 */
export function applyRealtimePayload(
  prev: FinanceState,
  table: string,
  payload: Pick<
    RealtimePostgresChangesPayload<Record<string, unknown>>,
    'eventType' | 'new' | 'old'
  >,
): FinanceState | null {
  const { eventType } = payload
  const newRow = payload.new as Record<string, unknown> | undefined
  const oldRow = payload.old as Record<string, unknown> | undefined

  if (eventType === 'DELETE') {
    const deletedId = typeof oldRow?.id === 'string' ? oldRow.id : null
    if (table === 'user_settings') return prev
    if (!deletedId) return null

    switch (table) {
      case 'transactions':
        return {
          ...prev,
          transactions: prev.transactions.filter((t) => t.id !== deletedId),
        }
      case 'wallets':
        return {
          ...prev,
          wallets: prev.wallets.filter((w) => w.id !== deletedId),
        }
      case 'categories':
        return {
          ...prev,
          categories: prev.categories.filter((c) => c.id !== deletedId),
        }
      case 'recurring_items':
        return {
          ...prev,
          recurringItems: prev.recurringItems.filter((r) => r.id !== deletedId),
        }
      case 'savings_goals':
        return {
          ...prev,
          savingsGoals: prev.savingsGoals.filter((g) => g.id !== deletedId),
        }
      case 'debts':
        return {
          ...prev,
          debts: prev.debts.filter((d) => d.id !== deletedId),
        }
      default:
        return prev
    }
  }

  if (!newRow || Object.keys(newRow).length === 0) {
    return null
  }

  switch (table) {
    case 'transactions': {
      const tx = toTransaction(newRow as unknown as TransactionRow)
      const merged = upsertById(prev.transactions, tx, true).sort((a, b) =>
        b.date.localeCompare(a.date),
      )
      return { ...prev, transactions: merged }
    }
    case 'wallets': {
      const wallet = toWallet(newRow as unknown as WalletRow)
      return { ...prev, wallets: upsertById(prev.wallets, wallet, false) }
    }
    case 'categories': {
      const category = toCategory(newRow as unknown as CategoryRow)
      return { ...prev, categories: upsertById(prev.categories, category, false) }
    }
    case 'recurring_items': {
      const item = toRecurring(newRow as unknown as RecurringRow)
      return { ...prev, recurringItems: upsertById(prev.recurringItems, item, true) }
    }
    case 'savings_goals': {
      const goal = toGoal(newRow as unknown as SavingsGoalRow)
      return { ...prev, savingsGoals: upsertById(prev.savingsGoals, goal, true) }
    }
    case 'debts': {
      const debt = toDebt(newRow as unknown as DebtRow)
      return { ...prev, debts: upsertById(prev.debts, debt, true) }
    }
    case 'user_settings': {
      const settings = newRow as unknown as UserSettingsRow
      return {
        ...prev,
        monthlyBudget: Number(settings.monthly_budget) || DEFAULT_MONTHLY_BUDGET,
        categoryBudgets:
          settings.category_budgets && Object.keys(settings.category_budgets).length > 0
            ? settings.category_budgets
            : { ...DEFAULT_CATEGORY_BUDGETS },
      }
    }
    default:
      return prev
  }
}

export function useSupabaseFinance() {
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured)
  const [dataReady, setDataReady] = useState(false)
  const [state, setState] = useState<FinanceState>(createEmptyFinanceState)
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('loading')
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [sessionExpired, setSessionExpired] = useState(false)
  const [realtimeConnected, setRealtimeConnected] = useState(false)

  const userRef = useRef<User | null>(null)
  const stateRef = useRef<FinanceState>(state)
  // Ordered FIFO mutation queue prevents out-of-order write races and avoids losing multiple offline edits
  const pendingQueueRef = useRef<Array<() => Promise<void>>>([])
  const processingQueueRef = useRef(false)
  const deferredRefreshNeededRef = useRef(false)
  const expiringRef = useRef(false)
  const lastLocalMutationAtRef = useRef(0)
  const realtimeTimerRef = useRef<number | null>(null)

  useEffect(() => {
    userRef.current = user
  }, [user])

  useEffect(() => {
    stateRef.current = state
  }, [state])

  const loadUserData = useCallback(async (activeUser: User) => {
    if (!supabase) return
    setSyncStatus('loading')
    setErrorMessage(null)

    try {
      const { state: loaded, updatedAt } = await loadOrMigrateFinance(
        supabase,
        activeUser.id,
      )
      if (userRef.current?.id !== activeUser.id) return
      // Do not overwrite optimistic local state if user performed mutations while load was in flight
      if (processingQueueRef.current || pendingQueueRef.current.length > 0) {
        deferredRefreshNeededRef.current = true
        return
      }
      setState(loaded)
      stateRef.current = loaded
      setSyncStatus('saved')
      setLastSyncedAt(
        updatedAt
          ? new Date(updatedAt).toLocaleTimeString('vi-VN')
          : new Date().toLocaleTimeString('vi-VN'),
      )
      setDataReady(true)
    } catch (err) {
      if (userRef.current?.id !== activeUser.id) return
      setSyncStatus('error')
      setErrorMessage(
        err instanceof Error ? err.message : 'Không thể tải dữ liệu từ Supabase',
      )
      setDataReady(true)
    }
  }, [])

  const flushMutationQueue = useCallback(async (): Promise<boolean> => {
    if (processingQueueRef.current) return true
    if (pendingQueueRef.current.length === 0) return true

    processingQueueRef.current = true
    setSyncStatus('saving')
    setErrorMessage(null)

    try {
      while (pendingQueueRef.current.length > 0) {
        const nextOp = pendingQueueRef.current[0]
        if (!nextOp) break
        lastLocalMutationAtRef.current = Date.now()
        await nextOp()
        lastLocalMutationAtRef.current = Date.now()
        pendingQueueRef.current.shift()
      }

      setSyncStatus('saved')
      setLastSyncedAt(new Date().toLocaleTimeString('vi-VN'))

      if (deferredRefreshNeededRef.current && userRef.current) {
        deferredRefreshNeededRef.current = false
        const currentUser = userRef.current
        processingQueueRef.current = false
        void loadUserData(currentUser)
        return true
      }

      return true
    } catch (err) {
      // Keep the failed operation at the head of pendingQueueRef for ordered retry
      setSyncStatus('error')
      setErrorMessage(
        err instanceof Error ? err.message : 'Không thể đồng bộ lên Supabase',
      )
      return false
    } finally {
      processingQueueRef.current = false
    }
  }, [loadUserData])

  const enqueueCloudMutation = useCallback(
    (op: () => Promise<void>, clearPrevious = false) => {
      lastLocalMutationAtRef.current = Date.now()
      if (clearPrevious) {
        pendingQueueRef.current = [op]
      } else {
        pendingQueueRef.current.push(op)
      }
      return flushMutationQueue()
    },
    [flushMutationQueue],
  )

  const handleAuthUserChange = useCallback(
    (nextUser: User | null) => {
      const prevUserId = userRef.current?.id ?? null
      const nextUserId = nextUser?.id ?? null

      setUser(nextUser)
      userRef.current = nextUser
      setAuthLoading(false)

      if (!nextUser) {
        pendingQueueRef.current = []
        processingQueueRef.current = false
        deferredRefreshNeededRef.current = false
        const empty = createEmptyFinanceState()
        setState(empty)
        stateRef.current = empty
        setDataReady(false)
        setLastSyncedAt(null)
        setErrorMessage(null)
        return
      }

      if (prevUserId !== nextUserId) {
        pendingQueueRef.current = []
        deferredRefreshNeededRef.current = false
        setDataReady(false)
        void loadUserData(nextUser)
      }
    },
    [loadUserData],
  )

  useEffect(() => {
    if (!supabase) return
    let active = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      const sessionUser = data.session?.user ?? null
      if (sessionUser) {
        const lastActivity = readLastActivity()
        if (isSessionExpired(lastActivity)) {
          clearLastActivity()
          setSessionExpired(true)
          await supabase!.auth.signOut()
          if (!active) return
          handleAuthUserChange(null)
          return
        }
        writeLastActivity()
      }
      handleAuthUserChange(sessionUser)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'SIGNED_IN' && session?.user) {
        writeLastActivity()
        setSessionExpired(false)
      }
      handleAuthUserChange(session?.user ?? null)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [handleAuthUserChange])

  // Idle session timeout (30 minutes without user activity)
  useEffect(() => {
    if (!supabase || !user) return

    let timeoutId: number | null = null
    let lastWriteAt = readLastActivity() ?? writeLastActivity()

    const triggerExpire = () => {
      if (expiringRef.current) return
      expiringRef.current = true
      clearLastActivity()
      setSessionExpired(true)
      void supabase!.auth.signOut().finally(() => {
        expiringRef.current = false
      })
    }

    const scheduleExpiry = (referenceTime: number) => {
      if (timeoutId !== null) window.clearTimeout(timeoutId)
      const remainingMs = getRemainingSessionMs(referenceTime)
      if (remainingMs <= 0) {
        triggerExpire()
        return
      }
      timeoutId = window.setTimeout(() => {
        const latest = readLastActivity() ?? referenceTime
        if (isSessionExpired(latest)) {
          triggerExpire()
        } else {
          scheduleExpiry(latest)
        }
      }, remainingMs)
    }

    const recordActivity = () => {
      const now = Date.now()
      const latest = readLastActivity() ?? lastWriteAt
      if (isSessionExpired(latest, now)) {
        triggerExpire()
        return
      }
      if (now - lastWriteAt < ACTIVITY_THROTTLE_MS) return
      lastWriteAt = writeLastActivity(now)
      scheduleExpiry(lastWriteAt)
    }

    const checkOnResume = () => {
      if (document.visibilityState === 'hidden') return
      const latest = readLastActivity() ?? lastWriteAt
      if (isSessionExpired(latest)) {
        triggerExpire()
      } else {
        lastWriteAt = latest
        scheduleExpiry(latest)
      }
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== LAST_ACTIVITY_STORAGE_KEY || !event.newValue) return
      const parsed = Number(event.newValue)
      if (Number.isFinite(parsed) && parsed > 0) {
        lastWriteAt = parsed
        scheduleExpiry(parsed)
      }
    }

    scheduleExpiry(lastWriteAt)

    const activityEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'wheel',
      'touchstart',
      'mousemove',
    ]
    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, recordActivity, { passive: true })
    })
    window.addEventListener('focus', checkOnResume)
    window.addEventListener('storage', handleStorage)
    document.addEventListener('visibilitychange', checkOnResume)

    return () => {
      if (timeoutId !== null) window.clearTimeout(timeoutId)
      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, recordActivity)
      })
      window.removeEventListener('focus', checkOnResume)
      window.removeEventListener('storage', handleStorage)
      document.removeEventListener('visibilitychange', checkOnResume)
    }
  }, [user])

  // Auto-retry queued failed mutations on reconnect & warn on beforeunload if unsaved
  useEffect(() => {
    const handleOnline = () => {
      if (pendingQueueRef.current.length > 0 && userRef.current) {
        void flushMutationQueue()
      }
    }

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (processingQueueRef.current || pendingQueueRef.current.length > 0) {
        e.preventDefault()
        e.returnValue = ''
      }
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [flushMutationQueue])

  // Supabase Realtime multi-device sync subscription (Incremental Row Patching + Fallback)
  useEffect(() => {
    if (!supabase || !user) return

    const client = supabase
    const userId = user.id
    const tables = [
      'transactions',
      'wallets',
      'categories',
      'recurring_items',
      'debts',
      'savings_goals',
      'user_settings',
    ]

    const scheduleFullRefresh = () => {
      if (processingQueueRef.current || pendingQueueRef.current.length > 0) {
        deferredRefreshNeededRef.current = true
        return
      }
      if (realtimeTimerRef.current) window.clearTimeout(realtimeTimerRef.current)
      realtimeTimerRef.current = window.setTimeout(() => {
        realtimeTimerRef.current = null
        if (
          userRef.current?.id === userId &&
          !processingQueueRef.current &&
          pendingQueueRef.current.length === 0
        ) {
          void loadUserData(user)
        }
      }, 400)
    }

    const handleRealtimeEvent = (
      table: string,
      payload: RealtimePostgresChangesPayload<Record<string, unknown>>,
    ) => {
      // Ignore echo events immediately following our own local write
      if (Date.now() - lastLocalMutationAtRef.current < 800) return
      // Never clobber local state while offline/in-flight mutations exist in the queue
      if (processingQueueRef.current || pendingQueueRef.current.length > 0) {
        deferredRefreshNeededRef.current = true
        return
      }

      const patched = applyRealtimePayload(stateRef.current, table, payload)
      if (patched) {
        stateRef.current = patched
        setState(patched)
        setLastSyncedAt(new Date().toLocaleTimeString('vi-VN'))
      } else {
        scheduleFullRefresh()
      }
    }

    let channel = client.channel(`finance-realtime-${userId}`)
    for (const table of tables) {
      channel = channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
          filter: `user_id=eq.${userId}`,
        },
        (payload) => handleRealtimeEvent(table, payload),
      )
    }

    channel.subscribe((status) => {
      setRealtimeConnected(status === 'SUBSCRIBED')
    })

    return () => {
      setRealtimeConnected(false)
      if (realtimeTimerRef.current) {
        window.clearTimeout(realtimeTimerRef.current)
        realtimeTimerRef.current = null
      }
      void client.removeChannel(channel)
    }
  }, [user, loadUserData])

  // --- Row-Level Mutations (Optimistic UI + Ordered FIFO Cloud Queue) ---

  const saveTransaction = useCallback(
    (tx: Transaction, isEdit: boolean) => {
      setState((prev) => {
        const nextTransactions = isEdit
          ? prev.transactions.map((item) => (item.id === tx.id ? tx : item))
          : [tx, ...prev.transactions]
        const next = { ...prev, transactions: nextTransactions }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() => upsertTransaction(supabase!, activeUser.id, tx))
    },
    [enqueueCloudMutation],
  )

  const addTransactionsBatch = useCallback(
    (list: Transaction[]) => {
      if (list.length === 0) return
      setState((prev) => {
        const next = { ...prev, transactions: [...list, ...prev.transactions] }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() =>
        upsertTransactionsBatch(supabase!, activeUser.id, list),
      )
    },
    [enqueueCloudMutation],
  )

  const removeTransaction = useCallback(
    (id: string) => {
      setState((prev) => {
        const next = {
          ...prev,
          transactions: prev.transactions.filter((tx) => tx.id !== id),
        }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() => deleteTransactionById(supabase!, activeUser.id, id))
    },
    [enqueueCloudMutation],
  )

  const clearTransactions = useCallback(() => {
    setState((prev) => {
      const next = { ...prev, transactions: [] }
      stateRef.current = next
      return next
    })
    const activeUser = userRef.current
    if (!supabase || !activeUser) return
    void enqueueCloudMutation(() => clearUserTransactions(supabase!, activeUser.id))
  }, [enqueueCloudMutation])

  const saveWallet = useCallback(
    (wallet: Wallet, isEdit: boolean) => {
      setState((prev) => {
        const nextWallets = isEdit
          ? prev.wallets.map((w) => (w.id === wallet.id ? wallet : w))
          : [...prev.wallets, wallet]
        const next = { ...prev, wallets: nextWallets }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() => upsertWallet(supabase!, activeUser.id, wallet))
    },
    [enqueueCloudMutation],
  )

  const removeWallet = useCallback(
    (walletId: string) => {
      const remaining = stateRef.current.wallets.filter((w) => w.id !== walletId)
      if (remaining.length === 0) return false
      const fallbackId = remaining.find((w) => w.isDefault)?.id ?? remaining[0].id

      setState((prev) => {
        const next = reassignWalletInState(prev, walletId, fallbackId)
        stateRef.current = next
        return next
      })

      const activeUser = userRef.current
      if (supabase && activeUser) {
        void enqueueCloudMutation(() =>
          deleteWalletById(supabase!, activeUser.id, walletId, fallbackId),
        )
      }
      return true
    },
    [enqueueCloudMutation],
  )

  const saveCategory = useCallback(
    (category: CategoryMeta) => {
      setState((prev) => {
        const next = { ...prev, categories: [...prev.categories, category] }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() => upsertCategory(supabase!, activeUser.id, category))
    },
    [enqueueCloudMutation],
  )

  const removeCategory = useCallback(
    (categoryId: CategoryId) => {
      setState((prev) => {
        const next: FinanceState = {
          ...prev,
          categories: prev.categories.filter((c) => c.id !== categoryId),
          transactions: prev.transactions.map((tx) =>
            tx.category === categoryId ? { ...tx, category: 'other' } : tx,
          ),
          recurringItems: prev.recurringItems.map((r) =>
            r.category === categoryId ? { ...r, category: 'other' } : r,
          ),
        }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() =>
        deleteCategoryById(supabase!, activeUser.id, categoryId),
      )
    },
    [enqueueCloudMutation],
  )

  const saveRecurring = useCallback(
    (item: RecurringItem, isEdit: boolean) => {
      setState((prev) => {
        const nextItems = isEdit
          ? prev.recurringItems.map((r) => (r.id === item.id ? item : r))
          : [item, ...prev.recurringItems]
        const next = { ...prev, recurringItems: nextItems }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() =>
        upsertRecurringItem(supabase!, activeUser.id, item),
      )
    },
    [enqueueCloudMutation],
  )

  const removeRecurring = useCallback(
    (id: string) => {
      setState((prev) => {
        const next = {
          ...prev,
          recurringItems: prev.recurringItems.filter((r) => r.id !== id),
        }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() => deleteRecurringById(supabase!, activeUser.id, id))
    },
    [enqueueCloudMutation],
  )

  const saveGoal = useCallback(
    (goal: SavingsGoal, isEdit: boolean) => {
      setState((prev) => {
        const nextGoals = isEdit
          ? prev.savingsGoals.map((g) => (g.id === goal.id ? goal : g))
          : [goal, ...prev.savingsGoals]
        const next = { ...prev, savingsGoals: nextGoals }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() => upsertSavingsGoal(supabase!, activeUser.id, goal))
    },
    [enqueueCloudMutation],
  )

  const removeGoal = useCallback(
    (id: string) => {
      setState((prev) => {
        const next = {
          ...prev,
          savingsGoals: prev.savingsGoals.filter((g) => g.id !== id),
        }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() => deleteSavingsGoalById(supabase!, activeUser.id, id))
    },
    [enqueueCloudMutation],
  )

  const saveDebt = useCallback(
    (debt: DebtItem, isEdit: boolean) => {
      setState((prev) => {
        const nextDebts = isEdit
          ? prev.debts.map((d) => (d.id === debt.id ? debt : d))
          : [debt, ...prev.debts]
        const next = { ...prev, debts: nextDebts }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() => upsertDebt(supabase!, activeUser.id, debt))
    },
    [enqueueCloudMutation],
  )

  const removeDebt = useCallback(
    (id: string) => {
      setState((prev) => {
        const next = {
          ...prev,
          debts: prev.debts.filter((d) => d.id !== id),
        }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() => deleteDebtById(supabase!, activeUser.id, id))
    },
    [enqueueCloudMutation],
  )

  const saveBudgets = useCallback(
    (nextMonthlyBudget: number, nextCategoryBudgets: Record<string, number>) => {
      setState((prev) => {
        const next = {
          ...prev,
          monthlyBudget: nextMonthlyBudget,
          categoryBudgets: nextCategoryBudgets,
        }
        stateRef.current = next
        return next
      })
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      void enqueueCloudMutation(() =>
        upsertUserSettings(
          supabase!,
          activeUser.id,
          nextMonthlyBudget,
          nextCategoryBudgets,
        ),
      )
    },
    [enqueueCloudMutation],
  )

  const replaceAllData = useCallback(
    (nextState: FinanceState) => {
      setState(nextState)
      stateRef.current = nextState
      const activeUser = userRef.current
      if (!supabase || !activeUser) return
      // Supersedes any earlier queued row-level mutations with a single full state replacement
      void enqueueCloudMutation(
        () => replaceAllUserData(supabase!, activeUser.id, nextState),
        true,
      )
    },
    [enqueueCloudMutation],
  )

  const saveNow = useCallback(async () => {
    const activeUser = userRef.current
    if (!supabase || !activeUser) return false
    if (pendingQueueRef.current.length > 0) {
      return flushMutationQueue()
    }
    return enqueueCloudMutation(() =>
      replaceAllUserData(supabase!, activeUser.id, stateRef.current),
    )
  }, [enqueueCloudMutation, flushMutationQueue])

  const reloadFromCloud = useCallback(async () => {
    const activeUser = userRef.current
    if (!activeUser) return
    await loadUserData(activeUser)
  }, [loadUserData])

  // --- Auth Actions ---

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Chưa cấu hình Supabase.' }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: translateAuthError(error.message) }
    writeLastActivity()
    setSessionExpired(false)
    return { error: null }
  }, [])

  const signUp = useCallback(
    async (email: string, password: string, fullName?: string) => {
      if (!supabase) return { error: 'Chưa cấu hình Supabase.', needsEmailConfirm: false }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: fullName?.trim()
            ? { full_name: fullName.trim(), name: fullName.trim() }
            : undefined,
        },
      })
      if (error) {
        return { error: translateAuthError(error.message), needsEmailConfirm: false }
      }
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          error:
            'Email này đã được đăng ký trước đó nên Supabase không gửi lại mail. Hãy chuyển sang tab Đăng nhập (hoặc bấm gửi lại xác nhận nếu chưa kích hoạt).',
          needsEmailConfirm: false,
        }
      }
      const needsEmailConfirm = !data.session
      return { error: null, needsEmailConfirm }
    },
    [],
  )

  const resendConfirmation = useCallback(async (email: string) => {
    if (!supabase) return { error: 'Chưa cấu hình Supabase.' }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: window.location.origin,
      },
    })
    if (error) return { error: translateAuthError(error.message) }
    return { error: null }
  }, [])

  const updateDisplayName = useCallback(async (fullName: string) => {
    if (!supabase) return { error: 'Chưa cấu hình Supabase.' }
    const trimmed = fullName.trim()
    const { data, error } = await supabase.auth.updateUser({
      data: {
        full_name: trimmed || null,
        name: trimmed || null,
      },
    })
    if (error) return { error: translateAuthError(error.message) }
    if (data.user) {
      setUser(data.user)
      userRef.current = data.user
    }
    return { error: null }
  }, [])

  const signOut = useCallback(async () => {
    clearLastActivity()
    setSessionExpired(false)
    if (!supabase) return
    await supabase.auth.signOut()
  }, [])

  return {
    isConfigured: isSupabaseConfigured,
    user,
    authLoading,
    dataReady,
    sessionExpired,
    state,
    syncStatus,
    realtimeConnected,
    lastSyncedAt,
    errorMessage,
    saveTransaction,
    addTransactionsBatch,
    removeTransaction,
    clearTransactions,
    saveWallet,
    removeWallet,
    saveCategory,
    removeCategory,
    saveRecurring,
    removeRecurring,
    saveGoal,
    removeGoal,
    saveDebt,
    removeDebt,
    saveBudgets,
    replaceAllData,
    saveNow,
    reloadFromCloud,
    signIn,
    signUp,
    resendConfirmation,
    updateDisplayName,
    signOut,
  }
}
