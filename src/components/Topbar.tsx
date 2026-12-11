import {
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
} from 'lucide-react'
import type { Theme } from '../hooks/useTheme'
import type { DashboardTab } from './Sidebar'

interface TopbarProps {
  activeTab: DashboardTab
  monthLabel: string
  theme: Theme
  searchQuery: string
  onSearchChange: (q: string) => void
  onToggleTheme: () => void
  onPrevMonth: () => void
  onNextMonth: () => void
  onOpenAddModal: () => void
  onOpenMobileMenu: () => void
}

const TAB_HEADINGS: Record<DashboardTab, { lead: string; accent: string }> = {
  overview: { lead: 'Tổng quan', accent: 'tài chính' },
  transactions: { lead: 'Danh sách', accent: 'giao dịch' },
  budgets: { lead: 'Ngân sách', accent: 'trong tháng' },
  analytics: { lead: 'Báo cáo', accent: 'dòng tiền' },
}

export function Topbar({
  activeTab,
  monthLabel,
  theme,
  searchQuery,
  onSearchChange,
  onToggleTheme,
  onPrevMonth,
  onNextMonth,
  onOpenAddModal,
  onOpenMobileMenu,
}: TopbarProps) {
  const { lead, accent } = TAB_HEADINGS[activeTab]

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 pb-1">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Mở menu"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--edge-card)] bg-[var(--soft-2)] text-[var(--ink)] transition hover:bg-[var(--soft-3)] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div>
          <p className="text-xs font-medium text-[var(--muted)]">
            Thứ Sáu, 11/12 · Xin chào 👋
          </p>
          <h1 className="text-[26px] font-normal leading-tight tracking-[-0.8px] text-[var(--ink)] sm:text-[32px]">
            {lead}{' '}
            <em className="font-serif-accent text-[1.08em] text-[var(--brand)]">
              {accent}
            </em>
          </h1>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm giao dịch, ghi chú..."
            className="h-11 w-56 rounded-full border border-[var(--edge-card)] bg-[var(--soft-2)] pl-10 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] transition focus:w-64 focus:border-[var(--brand)] focus:bg-[var(--soft-3)] focus:outline-none"
          />
        </div>

        <div className="flex h-11 items-center rounded-full border border-[var(--edge-card)] bg-[var(--soft-2)] px-1.5">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Tháng trước"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--soft-3)] hover:text-[var(--ink)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-24 px-1.5 text-center text-xs font-medium text-[var(--ink)] sm:min-w-28 sm:text-sm">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Tháng sau"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--soft-3)] hover:text-[var(--ink)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--edge-card)] bg-[var(--soft-2)] text-[var(--ink)] transition hover:bg-[var(--soft-3)]"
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
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--brand)] px-4 text-sm font-medium text-white shadow-md shadow-[var(--brand)]/25 transition hover:brightness-110 active:scale-[0.98] sm:px-5"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Thêm giao dịch</span>
        </button>
      </div>
    </header>
  )
}
