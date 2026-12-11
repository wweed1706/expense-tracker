import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  Moon,
  PiggyBank,
  Plus,
  Sun,
  Wallet,
  X,
} from 'lucide-react'
import type { Theme } from '../hooks/useTheme'

export type DashboardTab = 'overview' | 'transactions' | 'budgets' | 'analytics'

interface SidebarProps {
  activeTab: DashboardTab
  onSelectTab: (tab: DashboardTab) => void
  theme: Theme
  onToggleTheme: () => void
  onOpenAddModal: () => void
  isOpenMobile: boolean
  onCloseMobile: () => void
}

const NAV_ITEMS: {
  id: DashboardTab
  label: string
  icon: typeof LayoutDashboard
}[] = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'transactions', label: 'Giao dịch', icon: ArrowLeftRight },
  { id: 'budgets', label: 'Ngân sách', icon: PiggyBank },
  { id: 'analytics', label: 'Báo cáo', icon: BarChart3 },
]

export function Sidebar({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  onOpenAddModal,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const handleNavClick = (tab: DashboardTab) => {
    onSelectTab(tab)
    onCloseMobile()
  }

  return (
    <>
      {/* Desktop Sticky Floating Icon Dock (68px, 34px radius) */}
      <aside
        aria-label="Điều hướng chính"
        className="claret-dock sticky top-5 hidden h-[calc(100dvh-40px)] min-h-[540px] w-[68px] shrink-0 flex-col items-center justify-between rounded-[34px] px-2.5 py-4 text-[var(--on-dock)] lg:flex"
      >
        <div className="flex flex-col items-center gap-5">
          <button
            type="button"
            onClick={() => handleNavClick('overview')}
            title="ExpenseFlow · Tổng quan"
            aria-label="ExpenseFlow"
            className="flex h-[46px] w-[46px] items-center justify-center rounded-full bg-[var(--brand)] text-white shadow-md shadow-black/30 transition hover:scale-105"
          >
            <Wallet className="h-5 w-5" />
          </button>

          <nav className="flex flex-col items-center gap-2.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavClick(id)}
                  title={label}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative flex h-[46px] w-[46px] items-center justify-center rounded-full transition-all duration-200 ${
                    active
                      ? 'bg-[var(--dock-disc)] text-[var(--on-disc)] shadow-[0_0_24px_rgba(255,246,248,0.45)]'
                      : 'text-[var(--on-dock)]/75 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  <Icon className="h-[19px] w-[19px]" />
                  <span className="pointer-events-none absolute left-[58px] z-30 whitespace-nowrap rounded-full bg-[var(--fx-dark)] px-3 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                    {label}
                  </span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2.5 border-t border-white/15 pt-4">
          <button
            type="button"
            onClick={onOpenAddModal}
            title="Thêm giao dịch mới"
            aria-label="Thêm giao dịch mới"
            className="flex h-[46px] w-[46px] items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/22"
          >
            <Plus className="h-[19px] w-[19px]" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Chuyển sang Light mode' : 'Chuyển sang Dark mode'}
            aria-label={theme === 'dark' ? 'Chuyển sang Light mode' : 'Chuyển sang Dark mode'}
            className="flex h-[46px] w-[46px] items-center justify-center rounded-full text-[var(--on-dock)]/80 transition hover:bg-white/12 hover:text-white"
          >
            {theme === 'dark' ? (
              <Sun className="h-[19px] w-[19px]" />
            ) : (
              <Moon className="h-[19px] w-[19px]" />
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Frosted Drawer */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`claret-dock fixed inset-y-4 left-4 z-50 flex w-64 flex-col justify-between rounded-[30px] p-5 text-[var(--on-dock)] transition-transform duration-200 lg:hidden ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-[120%]'
        }`}
      >
        <div>
          <div className="flex items-center justify-between pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--brand)] text-white">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-tight text-white">
                  ExpenseFlow
                </p>
                <p className="text-[11px] text-white/65">Claret Finance</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Đóng menu"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavClick(id)}
                  className={`flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-[var(--dock-disc)] text-[var(--on-disc)]'
                      : 'text-white/80 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="border-t border-white/15 pt-4">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex w-full items-center justify-between rounded-full bg-white/10 px-4 py-2.5 text-xs font-medium text-white transition hover:bg-white/16"
          >
            <span>{theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}</span>
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </aside>
    </>
  )
}
