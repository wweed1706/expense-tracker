import { ArrowDownLeft, ArrowUpRight, Landmark, PiggyBank } from 'lucide-react'
import { formatCurrency } from '../utils/format'

interface SummaryCardsProps {
  balance: number
  totalIncome: number
  totalExpense: number
  incomeCount: number
  expenseCount: number
}

export function SummaryCards({
  balance,
  totalIncome,
  totalExpense,
  incomeCount,
  expenseCount,
}: SummaryCardsProps) {
  const savingsRate =
    totalIncome > 0
      ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100))
      : 0

  return (
    <section className="grid grid-cols-1 gap-[18px] sm:grid-cols-2 xl:grid-cols-4">
      {/* Focal Brand Card: Net Balance */}
      <div className="claret-card-brand rounded-[30px] p-6">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-white/80">
            Số dư hiện tại
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/16 text-white">
            <Landmark className="h-[18px] w-[18px]" />
          </div>
        </div>
        <p className="mt-4 text-[clamp(26px,2.2vw,34px)] font-normal leading-none tracking-[-1.1px] text-white tabular-nums">
          {formatCurrency(balance)}
        </p>
        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/16 px-3 py-1 text-xs font-medium text-white/95">
          <span>Dòng tiền ròng trong tháng</span>
        </div>
      </div>

      {/* Translucent Glass Card: Total Income */}
      <div className="claret-card rounded-[30px] p-6">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-[var(--muted)]">
            Tổng thu nhập
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--green-bg)] text-[var(--green)]">
            <ArrowDownLeft className="h-[18px] w-[18px]" />
          </div>
        </div>
        <p className="mt-4 text-[clamp(26px,2.2vw,34px)] font-normal leading-none tracking-[-1.1px] text-[var(--ink)] tabular-nums">
          {formatCurrency(totalIncome)}
        </p>
        <div className="mt-4 flex items-center gap-2 text-xs text-[var(--muted)]">
          <span className="rounded-full bg-[var(--green-bg)] px-2.5 py-0.5 font-semibold text-[var(--green)]">
            +{incomeCount} khoản
          </span>
          <span>thu nhập</span>
        </div>
      </div>

      {/* Translucent Glass Card: Total Expense */}
      <div className="claret-card rounded-[30px] p-6">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-[var(--muted)]">
            Tổng chi tiêu
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--red-bg)] text-[var(--red)]">
            <ArrowUpRight className="h-[18px] w-[18px]" />
          </div>
        </div>
        <p className="mt-4 text-[clamp(26px,2.2vw,34px)] font-normal leading-none tracking-[-1.1px] text-[var(--ink)] tabular-nums">
          {formatCurrency(totalExpense)}
        </p>
        <div className="mt-4 flex items-center gap-2 text-xs text-[var(--muted)]">
          <span className="rounded-full bg-[var(--red-bg)] px-2.5 py-0.5 font-semibold text-[var(--red)]">
            {expenseCount} khoản
          </span>
          <span>chi tiêu</span>
        </div>
      </div>

      {/* Deep Espresso-Burgundy Card: Savings Rate */}
      <div className="claret-card-dark rounded-[30px] p-6">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-white/75">
            Tỉ lệ tiết kiệm
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/12 text-[#f2a0ad]">
            <PiggyBank className="h-[18px] w-[18px]" />
          </div>
        </div>
        <p className="mt-4 text-[clamp(28px,2.4vw,38px)] font-light leading-none tracking-[-1.4px] text-white tabular-nums">
          {savingsRate}%
        </p>
        <div className="mt-4 flex items-center gap-2 text-xs text-white/70">
          <span className="rounded-full bg-white/12 px-2.5 py-0.5 font-medium text-[#f8dde4]">
            Mục tiêu ≥ 20%
          </span>
        </div>
      </div>
    </section>
  )
}
