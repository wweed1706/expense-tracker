import type { User } from '@supabase/supabase-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DEFAULT_CATEGORIES,
  DEFAULT_CATEGORY_BUDGETS,
  DEFAULT_MONTHLY_BUDGET,
} from '../data/mockData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type {
  AppBackupData,
  CategoryMeta,
  RecurringItem,
  SavingsGoal,
  Transaction,
} from '../types/transaction'

export type CloudSyncStatus = 'loading' | 'saving' | 'saved' | 'error'

export interface FinanceState {
  transactions: Transaction[]
  monthlyBudget: number
  categoryBudgets: Record<string, number>
  categories: CategoryMeta[]
  recurringItems: RecurringItem[]
  savingsGoals: SavingsGoal[]
}

export function createEmptyFinanceState(): FinanceState {
  return {
    transactions: [],
    monthlyBudget: DEFAULT_MONTHLY_BUDGET,
    categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
    categories: [...DEFAULT_CATEGORIES],
    recurringItems: [],
    savingsGoals: [],
  }
}

function normalizePayload(raw: Partial<AppBackupData> | null | undefined): FinanceState {
  const empty = createEmptyFinanceState()
  if (!raw) return empty
  return {
    transactions: Array.isArray(raw.transactions) ? raw.transactions : empty.transactions,
    monthlyBudget:
      typeof raw.monthlyBudget === 'number' && raw.monthlyBudget > 0
        ? raw.monthlyBudget
        : empty.monthlyBudget,
    categoryBudgets:
      raw.categoryBudgets && Object.keys(raw.categoryBudgets).length > 0
        ? raw.categoryBudgets
        : empty.categoryBudgets,
    categories:
      Array.isArray(raw.categories) && raw.categories.length > 0
        ? raw.categories
        : empty.categories,
    recurringItems: Array.isArray(raw.recurringItems) ? raw.recurringItems : [],
    savingsGoals: Array.isArray(raw.savingsGoals) ? raw.savingsGoals : [],
  }
}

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

export function useSupabaseFinance() {
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured)
  const [dataReady, setDataReady] = useState(false)
  const [state, setState] = useState<FinanceState>(createEmptyFinanceState)
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('loading')
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const userRef = useRef<User | null>(null)
  const stateRef = useRef<FinanceState>(state)
  const saveTimerRef = useRef<number | null>(null)
  const dirtyRef = useRef(false)
  const saveSeqRef = useRef(0)

  useEffect(() => {
    userRef.current = user
  }, [user])

  useEffect(() => {
    stateRef.current = state
  }, [state])

  const persistSnapshot = useCallback(async (userId: string, nextState: FinanceState) => {
    if (!supabase) return false
    const seq = ++saveSeqRef.current
    setSyncStatus('saving')
    setErrorMessage(null)

    const payload: AppBackupData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...nextState,
    }

    const { error } = await supabase.from('user_finance_snapshots').upsert(
      {
        user_id: userId,
        payload,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    )

    // Ignore stale response if a newer save has already started or user changed
    if (seq !== saveSeqRef.current || userRef.current?.id !== userId) {
      return !error
    }

    if (error) {
      dirtyRef.current = true
      setSyncStatus('error')
      setErrorMessage(`Không thể lưu lên Supabase: ${error.message}`)
      return false
    }

    dirtyRef.current = false
    setSyncStatus('saved')
    setLastSyncedAt(new Date().toLocaleTimeString('vi-VN'))
    return true
  }, [])

  const loadUserSnapshot = useCallback(
    async (activeUser: User) => {
      if (!supabase) return
      setSyncStatus('loading')
      setErrorMessage(null)

      const { data, error } = await supabase
        .from('user_finance_snapshots')
        .select('payload, updated_at')
        .eq('user_id', activeUser.id)
        .maybeSingle()

      if (error) {
        setSyncStatus('error')
        setErrorMessage(`Không thể tải dữ liệu từ Supabase: ${error.message}`)
        setDataReady(true)
        return
      }

      if (data?.payload) {
        const hydrated = normalizePayload(data.payload as Partial<AppBackupData>)
        setState(hydrated)
        stateRef.current = hydrated
        setSyncStatus('saved')
        setLastSyncedAt(
          data.updated_at
            ? new Date(data.updated_at).toLocaleTimeString('vi-VN')
            : new Date().toLocaleTimeString('vi-VN'),
        )
        setDataReady(true)
        return
      }

      // Brand-new account: initialize an empty cloud snapshot
      const initial = createEmptyFinanceState()
      setState(initial)
      stateRef.current = initial
      await persistSnapshot(activeUser.id, initial)
      setDataReady(true)
    },
    [persistSnapshot],
  )

  const handleAuthUserChange = useCallback(
    (nextUser: User | null) => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
      }

      const prevUserId = userRef.current?.id ?? null
      const nextUserId = nextUser?.id ?? null

      setUser(nextUser)
      userRef.current = nextUser
      setAuthLoading(false)

      if (!nextUser) {
        dirtyRef.current = false
        const empty = createEmptyFinanceState()
        setState(empty)
        stateRef.current = empty
        setDataReady(false)
        setLastSyncedAt(null)
        setErrorMessage(null)
        return
      }

      if (prevUserId !== nextUserId) {
        setDataReady(false)
        void loadUserSnapshot(nextUser)
      }
    },
    [loadUserSnapshot],
  )

  // Listen to Supabase auth state
  useEffect(() => {
    if (!supabase) return
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      handleAuthUserChange(data.session?.user ?? null)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      handleAuthUserChange(session?.user ?? null)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [handleAuthUserChange])

  useEffect(() => {
    const flushIfDirty = () => {
      const activeUser = userRef.current
      if (!activeUser || !dirtyRef.current) return
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
      }
      void persistSnapshot(activeUser.id, stateRef.current)
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushIfDirty()
      }
    }

    const handleOnline = () => {
      flushIfDirty()
    }

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current || saveTimerRef.current !== null) {
        flushIfDirty()
        e.preventDefault()
        e.returnValue = ''
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('online', handleOnline)
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('beforeunload', handleBeforeUnload)
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
    }
  }, [persistSnapshot])

  const scheduleSave = useCallback(
    (nextState: FinanceState) => {
      const activeUser = userRef.current
      if (!activeUser) return
      dirtyRef.current = true
      setSyncStatus('saving')
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null
        void persistSnapshot(activeUser.id, nextState)
      }, 300)
    },
    [persistSnapshot],
  )

  const updateFinance = useCallback(
    (updater: (prev: FinanceState) => FinanceState) => {
      setState((prev) => {
        const next = updater(prev)
        stateRef.current = next
        scheduleSave(next)
        return next
      })
    },
    [scheduleSave],
  )

  const saveNow = useCallback(async () => {
    const activeUser = userRef.current
    if (!activeUser) return false
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
    return persistSnapshot(activeUser.id, stateRef.current)
  }, [persistSnapshot])

  const reloadFromCloud = useCallback(async () => {
    const activeUser = userRef.current
    if (!activeUser) return
    await loadUserSnapshot(activeUser)
  }, [loadUserSnapshot])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Chưa cấu hình Supabase.' }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: translateAuthError(error.message) }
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
      // Supabase returns an empty identities array when the email is already registered
      // and intentionally does not send another confirmation email.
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
    if (!supabase) return
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
      if (userRef.current) {
        await persistSnapshot(userRef.current.id, stateRef.current)
      }
    }
    await supabase.auth.signOut()
  }, [persistSnapshot])

  return {
    isConfigured: isSupabaseConfigured,
    user,
    authLoading,
    dataReady,
    state,
    syncStatus,
    lastSyncedAt,
    errorMessage,
    updateFinance,
    saveNow,
    reloadFromCloud,
    signIn,
    signUp,
    resendConfirmation,
    updateDisplayName,
    signOut,
  }
}
