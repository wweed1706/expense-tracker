import { CATEGORIES, CATEGORY_BUDGETS } from '../data/mockData'
import type { CategoryId, Transaction } from '../types/transaction'
import { formatCurrency } from '../utils/format'
import { CategoryIcon } from './CategoryIcon'

interface BudgetGridProps {
  transactions: Transaction[]
}

export function BudgetGrid({ transactions }: BudgetGridProps) {
  const spentByCategory = transactions
    .filter((tx) => tx.type === 'expense')
    .reduce<Partial<Record<CategoryId, number>>>((acc, tx) => {
      acc[tx.category] = (acc[tx.category] ?? 0) + tx.amount
      return acc
    }, {})

  const entries = Object.entries(CATEGORY_BUDGETS) as [CategoryId, number][]

  return (
    <section className="grid grid-cols-1 gap-[18px] sm:grid-cols-2 xl:grid-cols-3">
      {entries.map(([categoryId, limit]) => {
        const meta = CATEGORIES[categoryId]
        const spent = spentByCategory[categoryId] ?? 0
        const percent = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0
        const over = spent > limit

        return (
          <div key={categoryId} className="claret-card rounded-[30px] p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-full ${meta.bgClass} ${meta.textClass}`}
                >
                  <CategoryIcon category={categoryId} className="h-[18px] w-[18px]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--ink)]">
                    {meta.label}
                  </h3>
                  <p className="text-xs text-[var(--muted)] tabular-nums">
                    Hạn mức {formatCurrency(limit)}
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                  over
                    ? 'bg-[var(--red-bg)] text-[var(--red)]'
                    : percent >= 80
                      ? 'bg-[var(--amber-bg)] text-[var(--amber)]'
                      : 'bg-[var(--green-bg)] text-[var(--green)]'
                }`}
              >
                {percent}%
              </span>
            </div>

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--line)]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  over ? 'bg-[var(--red)]' : meta.barClass
                }`}
                style={{ width: `${percent}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-xs tabular-nums">
              <span className="font-semibold text-[var(--ink)]">
                Đã chi {formatCurrency(spent)}
              </span>
              <span
                className={
                  over ? 'font-medium text-[var(--red)]' : 'text-[var(--muted)]'
                }
              >
                {over
                  ? `Vượt ${formatCurrency(spent - limit)}`
                  : `Còn ${formatCurrency(limit - spent)}`}
              </span>
            </div>
          </div>
        )
      })}
    </section>
  )
}
