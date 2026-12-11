import type { MonthlyCashflowPoint } from '../data/mockData'
import { formatCompactCurrency, formatCurrency } from '../utils/format'

interface CashflowChartProps {
  data: MonthlyCashflowPoint[]
}

export function CashflowChart({ data }: CashflowChartProps) {
  const maxVal = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]))
  const ceiling = Math.ceil(maxVal / 5_000_000) * 5_000_000
  const ticks = [ceiling, ceiling * 0.75, ceiling * 0.5, ceiling * 0.25, 0]

  return (
    <section className="claret-card rounded-[30px] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-normal tracking-[-0.4px] text-[var(--ink)]">
            Dòng tiền{' '}
            <em className="font-serif-accent text-[1.08em] text-[var(--brand)]">
              6 tháng
            </em>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            So sánh tổng thu nhập và chi tiêu hàng tháng
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-full bg-[var(--soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-2)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand)]" />
            Thu nhập
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand-light)]/55" />
            Chi tiêu
          </span>
        </div>
      </div>

      <div className="mt-6 flex gap-3">
        <div className="flex h-56 flex-col justify-between pb-7 text-right text-[11px] tabular-nums text-[var(--muted)]">
          {ticks.map((tick) => (
            <span key={tick}>{formatCompactCurrency(tick)}</span>
          ))}
        </div>

        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between">
            {ticks.map((tick) => (
              <div
                key={tick}
                className="border-b border-dashed border-[var(--line)]"
              />
            ))}
          </div>

          <div className="relative grid h-56 grid-cols-6 items-end gap-2 pb-7 sm:gap-4">
            {data.map((item) => {
              const incomeHeight = Math.max(5, Math.round((item.income / ceiling) * 100))
              const expenseHeight = Math.max(5, Math.round((item.expense / ceiling) * 100))

              return (
                <div
                  key={item.month}
                  className="group relative flex h-full flex-col items-center justify-end"
                >
                  <div className="claret-modal pointer-events-none absolute -top-12 z-20 hidden whitespace-nowrap rounded-2xl px-3 py-1.5 text-[11px] group-hover:block">
                    <p className="font-semibold text-[var(--brand)] tabular-nums">
                      Thu: {formatCurrency(item.income)}
                    </p>
                    <p className="font-medium text-[var(--muted)] tabular-nums">
                      Chi: {formatCurrency(item.expense)}
                    </p>
                  </div>

                  <div className="flex h-full w-full items-end justify-center gap-1.5 sm:gap-2">
                    <div
                      className="w-3.5 rounded-full bg-[var(--brand)] transition-all duration-300 group-hover:brightness-110 sm:w-4"
                      style={{ height: `${incomeHeight}%` }}
                    />
                    <div
                      className="w-3.5 rounded-full bg-[var(--brand-light)]/50 transition-all duration-300 group-hover:bg-[var(--brand-light)]/80 sm:w-4"
                      style={{ height: `${expenseHeight}%` }}
                    />
                  </div>

                  <span className="absolute -bottom-7 text-xs font-medium text-[var(--muted)]">
                    {item.month}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
