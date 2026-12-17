import {
  BookOpen,
  Compass,
  Flame,
  HeartPulse,
  LogOut,
  Moon,
  NotebookPen,
  Plus,
  Settings,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react'
import type { Theme } from '../hooks/useTheme'
import type { AppPillar } from '../types/life'

export type { AppPillar }

interface SidebarProps {
  activePillar: AppPillar
  onSelectPillar: (pillar: AppPillar) => void
  theme: Theme
  onToggleTheme: () => void
  onOpenAddModal: () => void
  onSignOut: () => void
  isOpenMobile: boolean
  onCloseMobile: () => void
}

const PILLAR_ITEMS: {
  id: AppPillar
  label: string
  shortcut: string
  icon: typeof Compass
}[] = [
  { id: 'hub', label: 'Life Hub 360°', shortcut: '1', icon: Compass },
  { id: 'finance', label: 'Tài chính', shortcut: '2', icon: Wallet },
  { id: 'habits', label: 'Thói quen & Kỷ luật', shortcut: '3', icon: Flame },
  { id: 'health', label: 'Sức khỏe & Sinh hoạt', shortcut: '4', icon: HeartPulse },
  { id: 'productivity', label: 'Công việc & Tập trung', shortcut: '5', icon: Target },
  { id: 'learning', label: 'Học tập & Đọc sách', shortcut: '6', icon: BookOpen },
  { id: 'journal', label: 'Tâm trạng & Nhật ký', shortcut: '7', icon: NotebookPen },
  { id: 'settings', label: 'Cài đặt & Dữ liệu', shortcut: '8', icon: Settings },
]

export function Sidebar({
  activePillar,
  onSelectPillar,
  theme,
  onToggleTheme,
  onOpenAddModal,
  onSignOut,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const handleNavClick = (pillar: AppPillar) => {
    onSelectPillar(pillar)
    onCloseMobile()
  }

  return (
    <>
      {/* Desktop Sticky Floating Icon Dock (62px, 31px radius) */}
      <aside
        aria-label="Điều hướng trụ cột LifeFlow"
        className="claret-dock sticky top-5 hidden h-[calc(100dvh-2.5rem)] max-h-[calc(100dvh-2.5rem)] w-[62px] shrink-0 flex-col items-center justify-between self-start rounded-[31px] px-2 py-3 text-[var(--on-dock)] lg:flex"
      >
        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleNavClick('hub')}
            title="LifeFlow · Bàn điều khiển 360°"
            aria-label="LifeFlow"
            className="h-10 w-10 overflow-hidden rounded-[12px] shadow-md shadow-black/35 transition hover:scale-105"
          >
            <img
              src="/icon-192.png"
              alt="LifeFlow"
              className="h-full w-full object-cover"
            />
          </button>

          <nav className="flex flex-col items-center gap-1">
            {PILLAR_ITEMS.map(({ id, label, shortcut, icon: Icon }) => {
              const active = activePillar === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavClick(id)}
                  title={`${label} (${shortcut})`}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 xl:h-10 xl:w-10 ${
                    active
                      ? 'bg-[var(--dock-disc)] text-[var(--on-disc)] shadow-[0_0_20px_rgba(255,246,248,0.42)]'
                      : 'text-[var(--on-dock)]/75 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  <Icon className="h-[17px] w-[17px] xl:h-[18px] xl:w-[18px]" />
                  <span className="pointer-events-none absolute left-[54px] z-30 -translate-x-1 whitespace-nowrap rounded-full bg-[var(--fx-dark)] px-3 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-all duration-200 ease-out group-hover:translate-x-0 group-hover:opacity-100">
                    {label}
                  </span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-1 border-t border-white/15 pt-2">
          <button
            type="button"
            onClick={onOpenAddModal}
            title="Thêm giao dịch tài chính (N)"
            aria-label="Thêm giao dịch tài chính"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/22 xl:h-10 xl:w-10"
          >
            <Plus className="h-[17px] w-[17px]" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Chuyển sang Light mode' : 'Chuyển sang Dark mode'}
            aria-label={theme === 'dark' ? 'Chuyển sang Light mode' : 'Chuyển sang Dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--on-dock)]/80 transition hover:bg-white/12 hover:text-white xl:h-10 xl:w-10"
          >
            {theme === 'dark' ? (
              <Sun className="h-[17px] w-[17px]" />
            ) : (
              <Moon className="h-[17px] w-[17px]" />
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            title="Đăng xuất"
            aria-label="Đăng xuất"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--on-dock)]/75 transition hover:bg-white/12 hover:text-[#ff9bb5] xl:h-10 xl:w-10"
          >
            <LogOut className="h-[17px] w-[17px]" />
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
        className={`claret-dock fixed inset-y-4 left-4 z-50 flex w-68 flex-col justify-between rounded-[30px] p-5 text-[var(--on-dock)] transition-transform duration-200 lg:hidden ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-[120%]'
        }`}
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 overflow-hidden rounded-[12px] shadow-md shadow-black/30">
                <img
                  src="/icon-192.png"
                  alt="LifeFlow"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-tight text-white">
                  LifeFlow
                </p>
                <p className="text-[11px] text-white/65">Claret Personal OS</p>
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

          <nav className="space-y-1">
            {PILLAR_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activePillar === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavClick(id)}
                  className={`flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-xs font-medium transition ${
                    active
                      ? 'bg-[var(--dock-disc)] text-[var(--on-disc)]'
                      : 'text-white/80 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-white/15 pt-3">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex w-full items-center justify-between rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/16"
          >
            <span>{theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}</span>
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onCloseMobile()
              onSignOut()
            }}
            className="flex w-full items-center justify-between rounded-full bg-white/8 px-4 py-2 text-xs font-medium text-[#ffb4c6] transition hover:bg-white/16"
          >
            <span>Đăng xuất</span>
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>
    </>
  )
}
