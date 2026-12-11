import { ArrowDownLeft, ArrowUpRight, Landmark, PiggyBank } from 'lucide-react'
import { formatCurrency } from '../utils/format'

export interface PeriodComparison {
  balanceDeltaPct: number | null
  incomeDeltaPct: number | null
  expenseDeltaPct: number | null
  savingsRateDeltaPts: number | null
  label: string
}

interface SummaryCardsProps {
  balance: number
  totalIncome: number
  totalExpense: number
  incomeCount: number
  expenseCount: number
  comparison?: PeriodComparison
}

function formatDeltaPct(delta: number): string {
  const sign = delta > 0 ? '+' : ''
  return `${delta > 0 ? '↑' : delta < 0 ? '↓' : '•'} ${sign}${delta}%`
}

export function SummaryCards({
  balance,
  totalIncome,
  totalExpense,
  incomeCount,
  expenseCount,
  comparison,
}: SummaryCardsProps) {
  const savingsRate =
    totalIncome > 0
      ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100))
      : 0

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* Focal Brand Card: Net Balance */}
      <div className="claret-card-brand claret-card-hover rounded-[26px] p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-white/80">
            Số dư hiện tại
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/16 text-white">
            <Landmark className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-2.5 text-[clamp(22px,1.9vw,30px)] font-normal leading-none tracking-[-0.9px] text-white tabular-nums">
          {formatCurrency(balance)}
        </p>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-white/85">
          {comparison && comparison.balanceDeltaPct !== null ? (
            <>
              <span className="rounded-full bg-white/18 px-2.5 py-0.5 font-semibold text-white tabular-nums">
                {formatDeltaPct(comparison.balanceDeltaPct)}
              </span>
              <span className="text-white/75">{comparison.label}</span>
            </>
          ) : (
            <span className="rounded-full bg-white/16 px-2.5 py-0.5 font-medium text-white/95">
              Dòng tiền ròng
            </span>
          )}
        </div>
      </div>

      {/* Translucent Glass Card: Total Income */}
      <div className="claret-card claret-card-hover rounded-[26px] p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--muted)]">
            Tổng thu nhập
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--green-bg)] text-[var(--green)]">
            <ArrowDownLeft className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-2.5 text-[clamp(22px,1.9vw,30px)] font-normal leading-none tracking-[-0.9px] text-[var(--ink)] tabular-nums">
          {formatCurrency(totalIncome)}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
          {comparison && comparison.incomeDeltaPct !== null ? (
            <>
              <span
                className={`rounded-full px-2 py-0.5 font-semibold tabular-nums ${
                  comparison.incomeDeltaPct >= 0
                    ? 'bg-[var(--green-bg)] text-[var(--green)]'
                    : 'bg-[var(--red-bg)] text-[var(--red)]'
                }`}
              >
                {formatDeltaPct(comparison.incomeDeltaPct)}
              </span>
              <span>
                {comparison.label} • {incomeCount} khoản
              </span>
            </>
          ) : (
            <>
              <span className="rounded-full bg-[var(--green-bg)] px-2 py-0.5 font-semibold text-[var(--green)]">
                +{incomeCount} khoản
              </span>
              <span>thu nhập</span>
            </>
          )}
        </div>
      </div>

      {/* Translucent Glass Card: Total Expense */}
      <div className="claret-card claret-card-hover rounded-[26px] p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--muted)]">
            Tổng chi tiêu
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--red-bg)] text-[var(--red)]">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-2.5 text-[clamp(22px,1.9vw,30px)] font-normal leading-none tracking-[-0.9px] text-[var(--ink)] tabular-nums">
          {formatCurrency(totalExpense)}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
          {comparison && comparison.expenseDeltaPct !== null ? (
            <>
              <span
                className={`rounded-full px-2 py-0.5 font-semibold tabular-nums ${
                  comparison.expenseDeltaPct <= 0
                    ? 'bg-[var(--green-bg)] text-[var(--green)]'
                    : 'bg-[var(--red-bg)] text-[var(--red)]'
                }`}
              >
                {formatDeltaPct(comparison.expenseDeltaPct)}
              </span>
              <span>
                {comparison.label} • {expenseCount} khoản
              </span>
            </>
          ) : (
            <>
              <span className="rounded-full bg-[var(--red-bg)] px-2 py-0.5 font-semibold text-[var(--red)]">
                {expenseCount} khoản
              </span>
              <span>chi tiêu</span>
            </>
          )}
        </div>
      </div>

      {/* Deep Espresso-Burgundy Card: Savings Rate */}
      <div className="claret-card-dark claret-card-hover rounded-[26px] p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-white/75">
            Tỉ lệ tiết kiệm
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/12 text-[#f2a0ad]">
            <PiggyBank className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-2.5 text-[clamp(24px,2vw,32px)] font-light leading-none tracking-[-1.1px] text-white tabular-nums">
          {savingsRate}%
        </p>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-white/70">
          {comparison && comparison.savingsRateDeltaPts !== null ? (
            <>
              <span className="rounded-full bg-white/12 px-2 py-0.5 font-semibold text-[#f8dde4] tabular-nums">
                {comparison.savingsRateDeltaPts > 0
                  ? `↑ +${comparison.savingsRateDeltaPts}%`
                  : comparison.savingsRateDeltaPts < 0
                    ? `↓ ${comparison.savingsRateDeltaPts}%`
                    : '• 0%'}
              </span>
              <span>{comparison.label}</span>
            </>
          ) : (
            <span className="rounded-full bg-white/12 px-2 py-0.5 font-medium text-[#f8dde4]">
              Mục tiêu ≥ 20%
            </span>
          )}
        </div>
      </div>
    </section>
  )
}
