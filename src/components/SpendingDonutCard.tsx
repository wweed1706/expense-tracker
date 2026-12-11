import { getCategoryMeta } from '../data/mockData'
import type { CategoryId, CategoryMeta, Transaction } from '../types/transaction'
import { formatCompactCurrency, formatCurrency } from '../utils/format'

interface SpendingDonutCardProps {
  transactions: Transaction[]
  categoryMap: Record<CategoryId, CategoryMeta>
  totalExpense: number
}

export function SpendingDonutCard({
  transactions,
  categoryMap,
  totalExpense,
}: SpendingDonutCardProps) {
  const expenseByCategory = transactions
    .filter((tx) => tx.type === 'expense')
    .reduce<Record<CategoryId, number>>((acc, tx) => {
      acc[tx.category] = (acc[tx.category] ?? 0) + tx.amount
      return acc
    }, {})

  const items = Object.entries(expenseByCategory)
    .map(([categoryId, amount]) => ({
      meta: getCategoryMeta(categoryMap, categoryId),
      amount,
      percent: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount)

  const radius = 58
  const circumference = 2 * Math.PI * radius
  const segments = items.reduce<
    {
      meta: CategoryMeta
      amount: number
      percent: number
      dashLength: number
      dashOffset: number
      nextOffset: number
    }[]
  >((acc, item) => {
    const startFraction = acc.length > 0 ? acc[acc.length - 1].nextOffset : 0
    const fraction = totalExpense > 0 ? item.amount / totalExpense : 0
    acc.push({
      ...item,
      dashLength: Math.max(0, fraction * circumference - 2.5),
      dashOffset: -startFraction * circumference,
      nextOffset: startFraction + fraction,
    })
    return acc
  }, [])

  return (
    <section className="claret-card rounded-[26px] p-4 sm:p-5">
      <div>
        <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
          Phân bổ{' '}
          <em className="font-serif-accent text-[1.08em] text-[var(--brand)]">
            chi tiêu
          </em>
        </h2>
        <p className="mt-0.5 text-xs text-[var(--muted)]">
          Tỉ trọng các danh mục trong tháng
        </p>
      </div>

      {items.length === 0 ? (
        <div className="flex h-44 items-center justify-center text-xs text-[var(--muted)]">
          Chưa có dữ liệu chi tiêu trong tháng này.
        </div>
      ) : (
        <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
          <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
            <svg viewBox="0 0 148 148" className="h-full w-full -rotate-90">
              <circle
                cx="74"
                cy="74"
                r={radius}
                fill="none"
                strokeWidth="16"
                stroke="var(--line)"
              />
              {segments.map(({ meta, dashLength, dashOffset }) => (
                <circle
                  key={meta.id}
                  cx="74"
                  cy="74"
                  r={radius}
                  fill="none"
                  stroke={meta.color}
                  strokeWidth="16"
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="butt"
                  className="transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium text-[var(--muted)]">
                Tổng chi
              </span>
              <span className="mt-0.5 text-base font-semibold tracking-[-0.4px] text-[var(--ink)] tabular-nums">
                {formatCompactCurrency(totalExpense)}
              </span>
            </div>
          </div>

          <ul className="w-full flex-1 space-y-1.5">
            {items.slice(0, 5).map(({ meta, amount, percent }) => (
              <li
                key={meta.id}
                className="flex items-center justify-between rounded-[12px] px-2 py-1 text-xs transition hover:bg-[var(--soft)]"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span className="truncate font-medium text-[var(--ink-2)]">
                    {meta.label}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2 tabular-nums">
                  <span className="font-semibold text-[var(--ink)]">
                    {formatCurrency(amount)}
                  </span>
                  <span className="w-8 text-right text-[var(--muted)]">
                    {percent}%
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
