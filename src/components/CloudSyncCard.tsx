import type { User } from '@supabase/supabase-js'
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudUpload,
  Loader2,
  LogOut,
  RefreshCw,
  Smartphone,
} from 'lucide-react'
import type { CloudSyncStatus } from '../hooks/useSupabaseFinance'

interface CloudSyncCardProps {
  user: User
  status: CloudSyncStatus
  lastSyncedAt: string | null
  errorMessage: string | null
  canInstallPwa: boolean
  isPwaInstalled: boolean
  onInstallPwa: () => void
  onSignOut: () => Promise<void>
  onSaveNow: () => Promise<boolean>
  onReloadFromCloud: () => Promise<void>
}

export function CloudSyncCard({
  user,
  status,
  lastSyncedAt,
  errorMessage,
  canInstallPwa,
  isPwaInstalled,
  onInstallPwa,
  onSignOut,
  onSaveNow,
  onReloadFromCloud,
}: CloudSyncCardProps) {
  const isBusy = status === 'loading' || status === 'saving'
  const displayName =
    (user.user_metadata?.full_name as string | undefined) || user.email

  return (
    <section className="claret-card rounded-[26px] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
            <Cloud className="h-[18px] w-[18px]" />
          </div>
          <div>
            <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
              Tài khoản &{' '}
              <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                Supabase Cloud
              </em>
            </h2>
            <p className="text-xs text-[var(--muted)]">
              {displayName} ({user.email}) · Tự động lưu trực tiếp lên Supabase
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

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[var(--line)] bg-[var(--soft)] p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              status === 'error'
                ? 'bg-[var(--red-bg)] text-[var(--red)]'
                : status === 'saved'
                  ? 'bg-[var(--green-bg)] text-[var(--green)]'
                  : 'bg-[var(--brand-soft)] text-[var(--brand)]'
            }`}
          >
            {status === 'saving' || status === 'loading' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : status === 'error' ? (
              <AlertCircle className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>
              {status === 'saving'
                ? 'Đang lưu lên Supabase...'
                : status === 'loading'
                  ? 'Đang tải dữ liệu...'
                  : status === 'error'
                    ? 'Lỗi đồng bộ'
                    : 'Đã đồng bộ Supabase'}
            </span>
          </span>

          {lastSyncedAt && (
            <span className="text-xs text-[var(--muted)]">
              Cập nhật lúc {lastSyncedAt}
            </span>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void onReloadFromCloud()}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--line-2)] bg-[var(--soft-2)] px-3 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--soft-3)] disabled:opacity-60"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Tải lại từ Cloud</span>
          </button>

          {status === 'error' && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void onSaveNow()}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--brand)] px-3 text-xs font-medium text-white transition hover:brightness-110 disabled:opacity-60"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>Thử lưu lại</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => void onSignOut()}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--red-bg)] px-3.5 text-xs font-medium text-[var(--red)] transition hover:brightness-110"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Đăng xuất</span>
        </button>
      </div>

      {errorMessage && (
        <p className="mt-2.5 text-xs font-medium text-[var(--red)]">
          {errorMessage}
        </p>
      )}
    </section>
  )
}
