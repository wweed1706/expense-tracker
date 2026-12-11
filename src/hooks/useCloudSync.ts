import type { User } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { AppBackupData } from '../types/transaction'

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error'

interface UseCloudSyncOptions {
  getSnapshot: () => Omit<AppBackupData, 'version' | 'exportedAt'>
  onRestore: (data: AppBackupData) => void
  onNotify: (message: string) => void
}

export function useCloudSync({
  getSnapshot,
  onRestore,
  onNotify,
}: UseCloudSyncOptions) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<SyncStatus>('idle')
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) return
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (active) setUser(data.session?.user ?? null)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null)
      },
    )

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const signIn = async (email: string, password: string) => {
    if (!supabase) return
    setStatus('syncing')
    setErrorMessage(null)
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) {
      setStatus('error')
      setErrorMessage(error.message)
      return
    }
    setStatus('idle')
    onNotify('Đăng nhập Cloud Sync thành công')
  }

  const signUp = async (email: string, password: string) => {
    if (!supabase) return
    setStatus('syncing')
    setErrorMessage(null)
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) {
      setStatus('error')
      setErrorMessage(error.message)
      return
    }
    setStatus('idle')
    onNotify('Đã tạo tài khoản! Kiểm tra email nếu cần xác nhận.')
  }

  const signOut = async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setStatus('idle')
    setLastSyncedAt(null)
    onNotify('Đã đăng xuất khỏi Cloud Sync')
  }

  const pushToCloud = async () => {
    if (!supabase || !user) return
    setStatus('syncing')
    setErrorMessage(null)

    const payload: AppBackupData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...getSnapshot(),
    }

    const { error } = await supabase.from('user_finance_snapshots').upsert(
      {
        user_id: user.id,
        payload,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    )

    if (error) {
      setStatus('error')
      setErrorMessage(error.message)
      return
    }

    setStatus('synced')
    setLastSyncedAt(new Date().toLocaleTimeString('vi-VN'))
    onNotify('Đã đồng bộ dữ liệu lên Supabase Cloud')
  }

  const pullFromCloud = async () => {
    if (!supabase || !user) return
    setStatus('syncing')
    setErrorMessage(null)

    const { data, error } = await supabase
      .from('user_finance_snapshots')
      .select('payload, updated_at')
      .eq('user_id', user.id)
      .maybeSingle()

    if (error) {
      setStatus('error')
      setErrorMessage(error.message)
      return
    }

    if (!data?.payload) {
      setStatus('idle')
      onNotify('Chưa có bản sao lưu nào trên Cloud cho tài khoản này')
      return
    }

    onRestore(data.payload as AppBackupData)
    setStatus('synced')
    setLastSyncedAt(new Date().toLocaleTimeString('vi-VN'))
    onNotify('Đã tải dữ liệu mới nhất từ Supabase Cloud')
  }

  return {
    isConfigured: isSupabaseConfigured,
    user,
    status,
    lastSyncedAt,
    errorMessage,
    signIn,
    signUp,
    signOut,
    pushToCloud,
    pullFromCloud,
  }
}
