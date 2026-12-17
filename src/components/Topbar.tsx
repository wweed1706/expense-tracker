import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Menu,
  Moon,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react'
import type { CloudSyncStatus } from '../hooks/useSupabaseFinance'
import type { Theme } from '../hooks/useTheme'
import type { AppPillar, FinanceSubTab } from '../types/life'

interface TopbarProps {
  activePillar: AppPillar
  financeSubTab: FinanceSubTab
  lifeScore: number
  monthLabel: string
  theme: Theme
  userLabel: string
  syncStatus: CloudSyncStatus
  realtimeConnected?: boolean
  onRetrySave: () => void
  onToggleTheme: () => void
  onPrevMonth: () => void
  onNextMonth: () => void
  onOpenAddModal: () => void
  onSelectPillar: (pillar: AppPillar) => void
  onOpenMobileMenu: () => void
}

const PILLAR_HEADINGS: Record<AppPillar, { lead: string; accent: string }> = {
  hub: { lead: 'Bàn điều khiển', accent: 'cuộc sống' },
  finance: { lead: 'Quản trị', accent: 'tài chính' },
  habits: { lead: 'Thói quen &', accent: 'kỷ luật' },
  health: { lead: 'Sức khỏe &', accent: 'năng lượng' },
  productivity: { lead: 'Công việc &', accent: 'tập trung' },
  learning: { lead: 'Học tập &', accent: 'tri thức' },
  journal: { lead: 'Tâm trạng &', accent: 'nhật ký' },
  settings: { lead: 'Cài đặt &', accent: 'hệ thống' },
}

const FINANCE_SUB_HEADINGS: Record<FinanceSubTab, { lead: string; accent: string }> = {
  overview: { lead: 'Tổng quan', accent: 'tài chính' },
  wallets: { lead: 'Quản lý', accent: 'ví tiền' },
  transactions: { lead: 'Danh sách', accent: 'giao dịch' },
  debts: { lead: 'Sổ nợ &', accent: 'cho vay' },
  budgets: { lead: 'Ngân sách', accent: 'trong tháng' },
  analytics: { lead: 'Báo cáo', accent: 'dòng tiền' },
}

const WEEKDAYS_VI = [
  'Chủ Nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
]

function getDynamicGreeting(): string {
  const now = new Date()
  const weekday = WEEKDAYS_VI[now.getDay()]
  const day = String(now.getDate()).padStart(2, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const hour = now.getHours()

  let greeting = 'Chào buổi tối'
  if (hour >= 5 && hour < 12) greeting = 'Chào buổi sáng'
  else if (hour >= 12 && hour < 18) greeting = 'Chào buổi chiều'

  return `${weekday}, ${day}/${month} · ${greeting}`
}

export function Topbar({
  activePillar,
  financeSubTab,
  lifeScore,
  monthLabel,
  theme,
  userLabel,
  syncStatus,
  realtimeConnected = false,
  onRetrySave,
  onToggleTheme,
  onPrevMonth,
  onNextMonth,
  onOpenAddModal,
  onSelectPillar,
  onOpenMobileMenu,
}: TopbarProps) {
  const { lead, accent } =
    activePillar === 'finance'
      ? FINANCE_SUB_HEADINGS[financeSubTab]
      : PILLAR_HEADINGS[activePillar]
  const greetingLabel = getDynamicGreeting()
  const showMonthPicker = activePillar === 'finance' || activePillar === 'settings'

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Mở menu"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--edge-card)] bg-[var(--soft-2)] text-[var(--ink)] transition hover:bg-[var(--soft-3)] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div>
          <p className="text-[11px] font-medium text-[var(--muted)]">
            {greetingLabel} · <span className="text-[var(--ink-2)]">{userLabel}</span>
          </p>
          <h1 className="text-[19px] font-medium leading-tight tracking-[-0.4px] text-[var(--ink)] sm:text-[22px]">
            {lead}{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              {accent}
            </em>
          </h1>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
        {activePillar !== 'hub' && (
          <button
            type="button"
            onClick={() => onSelectPillar('hub')}
            title="Điểm cân bằng LifeFlow 360° — Nhấn để về Life Hub"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)]/70 px-3 text-xs font-semibold text-[var(--brand)] transition hover:bg-[var(--brand-soft)] md:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="tabular-nums">Life Score {lifeScore}/100</span>
          </button>
        )}

        {syncStatus === 'error' ? (
          <button
            type="button"
            onClick={onRetrySave}
            title="Nhấn để thử lưu lại lên Supabase"
            className="hidden h-9 items-center gap-1.5 rounded-full bg-[var(--red-bg)] px-3 text-xs font-semibold text-[var(--red)] transition hover:brightness-110 sm:inline-flex"
          >
            <AlertCircle className="h-3.5 w-3.5" />
            <span>Lỗi lưu · Thử lại</span>
          </button>
        ) : (
          <span
            title="Dữ liệu được đồng bộ trực tiếp với tài khoản của bạn"
            className={`hidden h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium sm:inline-flex ${
              syncStatus === 'saving' || syncStatus === 'loading'
                ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                : 'bg-[var(--soft-2)] text-[var(--muted)]'
            }`}
          >
            {syncStatus === 'saving' || syncStatus === 'loading' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--green)]" />
                <span>Đã lưu Cloud</span>
                {realtimeConnected && (
                  <span
                    title="Đang bật đồng bộ đa thiết bị thời gian thực (Realtime)"
                    className="ml-0.5 inline-flex items-center gap-1 rounded-full bg-[var(--green-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--green)]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--green)]" />
                    Live
                  </span>
                )}
              </>
            )}
          </span>
        )}

        {showMonthPicker && (
          <div className="flex h-9 items-center rounded-full border border-[var(--edge-card)] bg-[var(--soft-2)] px-1">
            <button
              type="button"
              onClick={onPrevMonth}
              aria-label="Tháng trước"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--soft-3)] hover:text-[var(--ink)]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-22 px-1.5 text-center text-xs font-medium text-[var(--ink)]">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={onNextMonth}
              aria-label="Tháng sau"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--soft-3)] hover:text-[var(--ink)]"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--edge-card)] bg-[var(--soft-2)] text-[var(--ink)] transition hover:bg-[var(--soft-3)]"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenAddModal}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--brand)] px-3.5 text-xs font-semibold text-white shadow-md shadow-[var(--brand)]/25 transition hover:brightness-110 active:scale-[0.98] sm:px-4"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Thêm giao dịch</span>
        </button>
      </div>
    </header>
  )
}
