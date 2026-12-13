import { useState } from 'react'
import type { MonthlyCashflowPoint } from '../data/mockData'
import { formatCompactCurrency, formatCurrency } from '../utils/format'

interface CashflowChartProps {
  data: MonthlyCashflowPoint[]
}

export function CashflowChart({ data }: CashflowChartProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)

  const maxVal = Math.max(0, ...data.flatMap((d) => [d.income, d.expense]))
  const ceiling = maxVal > 0 ? Math.ceil(maxVal / 5_000_000) * 5_000_000 : 10_000_000
  const ticks = [ceiling, ceiling * 0.75, ceiling * 0.5, ceiling * 0.25, 0]

  const activeItem =
    data.find((d) => d.monthKey === hoveredKey) ??
    data.find((d) => d.isSelected) ??
    data[data.length - 1]

  const activeNet = activeItem ? activeItem.income - activeItem.expense : 0
  const activeSavingsPct =
    activeItem && activeItem.income > 0
      ? Math.round((activeNet / activeItem.income) * 100)
      : 0

  return (
    <section className="claret-card flex h-full flex-col justify-between rounded-[26px] p-4 sm:p-5">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
            Dòng tiền{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              6 tháng
            </em>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Rê chuột hoặc chọn từng tháng để xem chi tiết Thu – Chi – Tiết kiệm
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-full border border-[var(--line)] bg-[var(--soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-2)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--green)]" />
            Thu nhập
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand)]" />
            Chi tiêu
          </span>
        </div>
      </div>

      {/* Live Interactive Month Inspector Strip (replaces overlapping floating tooltip) */}
      {activeItem && (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-[var(--line)] bg-[var(--soft)] px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 items-center rounded-full bg-[var(--solid)] px-2.5 text-[11px] font-semibold text-[var(--on-solid)]">
              {activeItem.month}
            </span>
            <span className="hidden text-[var(--muted)] sm:inline">Chi tiết tháng</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
            <span className="flex items-center gap-1.5 font-medium text-[var(--ink-2)]">
              <span className="h-2 w-2 rounded-full bg-[var(--green)]" />
              Thu:{' '}
              <strong className="font-semibold text-[var(--green)]">
                {formatCurrency(activeItem.income)}
              </strong>
            </span>
            <span className="flex items-center gap-1.5 font-medium text-[var(--ink-2)]">
              <span className="h-2 w-2 rounded-full bg-[var(--brand)]" />
              Chi:{' '}
              <strong className="font-semibold text-[var(--brand)]">
                {formatCurrency(activeItem.expense)}
              </strong>
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                activeNet >= 0
                  ? 'bg-[var(--green-bg)] text-[var(--green)]'
                  : 'bg-[var(--red-bg)] text-[var(--red)]'
              }`}
            >
              <span>
                Ròng: {activeNet >= 0 ? '+' : ''}
                {formatCompactCurrency(activeNet)}
              </span>
              {activeItem.income > 0 && (
                <span className="opacity-80">({activeSavingsPct}%)</span>
              )}
            </span>
          </div>
        </div>
      )}

      {/* Main Chart Area */}
      <div className="mt-5 flex gap-3">
        {/* Y-Axis */}
        <div className="flex h-48 flex-col justify-between pb-10 text-right text-[11px] font-medium tabular-nums text-[var(--muted)]">
          {ticks.map((tick) => (
            <span key={tick}>{formatCompactCurrency(tick)}</span>
          ))}
        </div>

        {/* Plot Area */}
        <div
          className="relative flex-1"
          onMouseLeave={() => setHoveredKey(null)}
        >
          {/* Horizontal Gridlines */}
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-10 flex flex-col justify-between">
            {ticks.map((tick, idx) => (
              <div
                key={tick}
                className={
                  idx === ticks.length - 1
                    ? 'border-b border-[var(--line-2)]'
                    : 'border-b border-dashed border-[var(--line-2)]/70'
                }
              />
            ))}
          </div>

          {/* 6 Month Columns */}
          <div className="relative grid h-48 grid-cols-6 items-end gap-1.5 pb-10 sm:gap-3">
            {data.map((item) => {
              const incomePct =
                item.income > 0
                  ? Math.max(5, Math.round((item.income / ceiling) * 100))
                  : 0
              const expensePct =
                item.expense > 0
                  ? Math.max(5, Math.round((item.expense / ceiling) * 100))
                  : 0
              const net = item.income - item.expense
              const isActive = activeItem?.monthKey === item.monthKey

              return (
                <button
                  key={item.monthKey}
                  type="button"
                  onMouseEnter={() => setHoveredKey(item.monthKey)}
                  onFocus={() => setHoveredKey(item.monthKey)}
                  onClick={() => setHoveredKey(item.monthKey)}
                  aria-label={`${item.month}: Thu ${formatCurrency(item.income)}, Chi ${formatCurrency(item.expense)}`}
                  className={`group relative flex h-full w-full flex-col items-center justify-end rounded-t-2xl px-1 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--brand)] ${
                    isActive ? 'bg-[var(--soft)]/85' : 'hover:bg-[var(--soft)]/55'
                  }`}
                >
                  {/* Bars Pair — exact height aligned with Y-axis gridlines */}
                  <div className="flex h-full w-full items-end justify-center gap-1.5 sm:gap-2.5">
                    {/* Income Bar */}
                    <div className="relative flex h-full w-3.5 items-end justify-center sm:w-6">
                      {item.income > 0 && (
                        <span
                          className={`pointer-events-none absolute left-1/2 hidden -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold tabular-nums transition-opacity sm:block ${
                            isActive
                              ? 'text-[var(--green)] opacity-100'
                              : 'text-[var(--muted)] opacity-85 group-hover:opacity-100'
                          }`}
                          style={{ bottom: `calc(${incomePct}% + 4px)` }}
                        >
                          {formatCompactCurrency(item.income)}
                        </span>
                      )}
                      <div
                        className={`w-full rounded-t-[8px] rounded-b-[3px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isActive
                            ? 'bg-[var(--green)] shadow-sm shadow-[var(--green)]/30'
                            : 'bg-[var(--green)]/80 group-hover:bg-[var(--green)]'
                        }`}
                        style={{ height: `${incomePct}%` }}
                      />
                    </div>

                    {/* Expense Bar */}
                    <div className="relative flex h-full w-3.5 items-end justify-center sm:w-6">
                      {item.expense > 0 && (
                        <span
                          className={`pointer-events-none absolute left-1/2 hidden -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold tabular-nums transition-opacity sm:block ${
                            isActive
                              ? 'text-[var(--brand)] opacity-100'
                              : 'text-[var(--muted)] opacity-85 group-hover:opacity-100'
                          }`}
                          style={{ bottom: `calc(${expensePct}% + 4px)` }}
                        >
                          {formatCompactCurrency(item.expense)}
                        </span>
                      )}
                      <div
                        className={`w-full rounded-t-[8px] rounded-b-[3px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isActive
                            ? 'bg-[var(--brand)] shadow-sm shadow-[var(--brand)]/30'
                            : 'bg-[var(--brand)]/75 group-hover:bg-[var(--brand)]'
                        }`}
                        style={{ height: `${expensePct}%` }}
                      />
                    </div>
                  </div>

                  {/* X-Axis Month Label + Net Surplus */}
                  <div className="absolute -bottom-10 flex flex-col items-center leading-tight">
                    <span
                      className={`text-xs ${
                        item.isSelected || isActive
                          ? 'font-semibold text-[var(--ink)]'
                          : 'font-medium text-[var(--muted)]'
                      }`}
                    >
                      {item.month}
                    </span>
                    <span
                      className={`mt-0.5 text-[10px] font-semibold tabular-nums ${
                        net > 0
                          ? 'text-[var(--green)]'
                          : net < 0
                            ? 'text-[var(--red)]'
                            : 'text-[var(--faint)]'
                      }`}
                    >
                      {net > 0 ? `+${formatCompactCurrency(net)}` : net < 0 ? formatCompactCurrency(net) : '0'}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
