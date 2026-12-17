import {
  ArrowLeftRight,
  BarChart3,
  HandCoins,
  LayoutDashboard,
  PiggyBank,
  Wallet,
} from 'lucide-react'
import type { FinanceSubTab } from '../types/life'

interface FinanceSubNavProps {
  activeSubTab: FinanceSubTab
  onSelectSubTab: (tab: FinanceSubTab) => void
}

const SUB_TABS: {
  id: FinanceSubTab
  label: string
  icon: typeof LayoutDashboard
}[] = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'wallets', label: 'Ví tiền', icon: Wallet },
  { id: 'transactions', label: 'Giao dịch', icon: ArrowLeftRight },
  { id: 'debts', label: 'Sổ nợ & Cho vay', icon: HandCoins },
  { id: 'budgets', label: 'Ngân sách', icon: PiggyBank },
  { id: 'analytics', label: 'Báo cáo', icon: BarChart3 },
]

export function FinanceSubNav({ activeSubTab, onSelectSubTab }: FinanceSubNavProps) {
  return (
    <nav
      aria-label="Phân mục Tài chính"
      className="claret-scroll flex items-center gap-1.5 overflow-x-auto rounded-full border border-[var(--edge-card)] bg-[var(--soft-2)] p-1.5"
    >
      {SUB_TABS.map(({ id, label, icon: Icon }) => {
        const active = activeSubTab === id
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectSubTab(id)}
            aria-current={active ? 'page' : undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              active
                ? 'bg-[var(--brand)] text-white shadow-sm shadow-[var(--brand)]/25'
                : 'text-[var(--ink-2)] hover:bg-[var(--soft-3)] hover:text-[var(--ink)]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        )
      })}
    </nav>
  )
}
