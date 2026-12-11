import type { User } from '@supabase/supabase-js'
import {
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  LogOut,
  Smartphone,
} from 'lucide-react'
import { useState } from 'react'
import type { SyncStatus } from '../hooks/useCloudSync'

interface CloudSyncCardProps {
  isConfigured: boolean
  user: User | null
  status: SyncStatus
  lastSyncedAt: string | null
  errorMessage: string | null
  canInstallPwa: boolean
  isPwaInstalled: boolean
  onInstallPwa: () => void
  onSignIn: (email: string, password: string) => Promise<void>
  onSignUp: (email: string, password: string) => Promise<void>
  onSignOut: () => Promise<void>
  onPushToCloud: () => Promise<void>
  onPullFromCloud: () => Promise<void>
}

export function CloudSyncCard({
  isConfigured,
  user,
  status,
  lastSyncedAt,
  errorMessage,
  canInstallPwa,
  isPwaInstalled,
  onInstallPwa,
  onSignIn,
  onSignUp,
  onSignOut,
  onPushToCloud,
  onPullFromCloud,
}: CloudSyncCardProps) {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const isBusy = status === 'syncing'

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || password.length < 6) return
    if (authMode === 'signin') {
      await onSignIn(email.trim(), password)
    } else {
      await onSignUp(email.trim(), password)
    }
  }

  return (
    <section className="claret-card rounded-[26px] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-full ${
              isConfigured
                ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                : 'bg-[var(--soft-2)] text-[var(--muted)]'
            }`}
          >
            {isConfigured ? (
              <Cloud className="h-[18px] w-[18px]" />
            ) : (
              <CloudOff className="h-[18px] w-[18px]" />
            )}
          </div>
          <div>
            <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
              Cloud Sync &{' '}
              <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                PWA
              </em>
            </h2>
            <p className="text-xs text-[var(--muted)]">
              {isConfigured
                ? user
                  ? `Đang kết nối: ${user.email}`
                  : 'Đăng nhập để đồng bộ đa thiết bị qua Supabase'
                : 'Đang chạy chế độ Offline-First (localStorage)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isPwaInstalled ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--green-bg)] px-3 py-1 text-xs font-semibold text-[var(--green)]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Đã cài đặt App (PWA)
            </span>
          ) : canInstallPwa ? (
            <button
              type="button"
              onClick={onInstallPwa}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--solid)] px-4 text-xs font-medium text-[var(--on-solid)] transition hover:opacity-90"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Cài đặt lên thiết bị</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--soft)] px-3 py-1 text-xs font-medium text-[var(--muted)]">
              <Smartphone className="h-3.5 w-3.5" />
              PWA sẵn sàng (Add to Home Screen)
            </span>
          )}
        </div>
      </div>

      {!isConfigured ? (
        <div className="mt-4 rounded-[18px] border border-[var(--line)] bg-[var(--soft)] p-3.5 text-xs text-[var(--ink-2)]">
          <p className="font-semibold text-[var(--ink)]">
            Kích hoạt đồng bộ đám mây Supabase (tùy chọn):
          </p>
          <ol className="mt-1.5 list-inside list-decimal space-y-1 text-[var(--muted)]">
            <li>
              Tạo dự án miễn phí tại Supabase và chạy file{' '}
              <code className="rounded bg-[var(--soft-2)] px-1.5 py-0.5 text-[var(--ink)]">
                supabase/schema.sql
              </code>{' '}
              trong SQL Editor (đã bật sẵn Row Level Security).
            </li>
            <li>
              Sao chép{' '}
              <code className="rounded bg-[var(--soft-2)] px-1.5 py-0.5 text-[var(--ink)]">
                .env.example
              </code>{' '}
              thành{' '}
              <code className="rounded bg-[var(--soft-2)] px-1.5 py-0.5 text-[var(--ink)]">
                .env
              </code>{' '}
              và điền <code className="text-[var(--ink)]">VITE_SUPABASE_URL</code> +{' '}
              <code className="text-[var(--ink)]">VITE_SUPABASE_ANON_KEY</code>.
            </li>
            <li>Khởi động lại server để đăng nhập và đồng bộ giữa máy tính & điện thoại.</li>
          </ol>
        </div>
      ) : user ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[var(--line)] bg-[var(--soft)] p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={onPushToCloud}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--brand)] px-4 text-xs font-medium text-white shadow-sm shadow-[var(--brand)]/25 transition hover:brightness-110 disabled:opacity-60"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>{isBusy ? 'Đang đồng bộ...' : 'Đẩy lên Cloud'}</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={onPullFromCloud}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--line-2)] bg-[var(--soft-2)] px-4 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--soft-3)] disabled:opacity-60"
            >
              <CloudDownload className="h-3.5 w-3.5" />
              <span>Tải từ Cloud</span>
            </button>

            {lastSyncedAt && (
              <span className="text-xs text-[var(--muted)]">
                Đồng bộ lúc {lastSyncedAt}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--red-bg)] px-3 text-xs font-medium text-[var(--red)] transition hover:brightness-110"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleAuthSubmit}
          className="mt-4 grid grid-cols-1 gap-2 rounded-[18px] border border-[var(--line)] bg-[var(--soft)] p-3.5 sm:grid-cols-12"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email tài khoản Supabase"
            className="h-9 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none sm:col-span-4"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mật khẩu (≥ 6 ký tự)"
            className="h-9 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none sm:col-span-4"
          />
          <button
            type="submit"
            disabled={isBusy}
            className="h-9 rounded-full bg-[var(--brand)] px-4 text-xs font-medium text-white transition hover:brightness-110 disabled:opacity-60 sm:col-span-2"
          >
            {authMode === 'signin' ? 'Đăng nhập' : 'Đăng ký'}
          </button>
          <button
            type="button"
            onClick={() =>
              setAuthMode((m) => (m === 'signin' ? 'signup' : 'signin'))
            }
            className="h-9 rounded-full border border-[var(--line-2)] px-3 text-xs font-medium text-[var(--muted)] transition hover:text-[var(--ink)] sm:col-span-2"
          >
            {authMode === 'signin' ? 'Tạo tài khoản' : 'Đã có tài khoản'}
          </button>
        </form>
      )}

      {errorMessage && (
        <p className="mt-2.5 text-xs font-medium text-[var(--red)]">
          Lỗi: {errorMessage}
        </p>
      )}
    </section>
  )
}
