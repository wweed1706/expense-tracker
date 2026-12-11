import { CATEGORIES } from '../data/mockData'
import type { CategoryId, Transaction } from '../types/transaction'
import { formatCurrency } from '../utils/format'

interface CategoryBreakdownProps {
  transactions: Transaction[]
  totalExpense: number
  monthlyBudget: number
}

export function CategoryBreakdown({
  transactions,
  totalExpense,
  monthlyBudget,
}: CategoryBreakdownProps) {
  const budgetPercent =
    monthlyBudget > 0 ? Math.min(100, Math.round((totalExpense / monthlyBudget) * 100)) : 0
  const remaining = monthlyBudget - totalExpense
  const isOverBudget = remaining < 0

  const expenseByCategory = transactions
    .filter((tx) => tx.type === 'expense')
    .reduce<Partial<Record<CategoryId, number>>>((acc, tx) => {
      acc[tx.category] = (acc[tx.category] ?? 0) + tx.amount
      return acc
    }, {})

  const sortedCategories = Object.entries(expenseByCategory)
    .map(([categoryId, amount]) => ({
      meta: CATEGORIES[categoryId as CategoryId],
      amount: amount ?? 0,
      percent: totalExpense > 0 ? Math.round(((amount ?? 0) / totalExpense) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount)

  return (
    <aside className="space-y-[18px]">
      <div className="claret-card rounded-[30px] p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-normal tracking-[-0.4px] text-[var(--ink)]">
            Ngân sách{' '}
            <em className="font-serif-accent text-[1.08em] text-[var(--brand)]">
              tháng
            </em>
          </h2>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${
              isOverBudget
                ? 'bg-[var(--red-bg)] text-[var(--red)]'
                : budgetPercent >= 80
                  ? 'bg-[var(--amber-bg)] text-[var(--amber)]'
                  : 'bg-[var(--brand-soft)] text-[var(--brand)]'
            }`}
          >
            {budgetPercent}%
          </span>
        </div>

        <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-[var(--line)]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isOverBudget
                ? 'bg-[var(--red)]'
                : budgetPercent >= 80
                  ? 'bg-[var(--amber)]'
                  : 'bg-[var(--brand)]'
            }`}
            style={{ width: `${budgetPercent}%` }}
          />
        </div>

        <div className="mt-3.5 flex items-center justify-between text-xs tabular-nums">
          <span className="text-[var(--muted)]">
            Đã chi{' '}
            <strong className="font-semibold text-[var(--ink)]">
              {formatCurrency(totalExpense)}
            </strong>
          </span>
          <span className="text-[var(--muted)]">
            Hạn mức {formatCurrency(monthlyBudget)}
          </span>
        </div>

        <p
          className={`mt-4 rounded-[20px] px-4 py-2.5 text-xs font-medium ${
            isOverBudget
              ? 'bg-[var(--red-bg)] text-[var(--red)]'
              : 'bg-[var(--soft)] text-[var(--ink-2)]'
          }`}
        >
          {isOverBudget
            ? `Bạn đã vượt ngân sách ${formatCurrency(Math.abs(remaining))}.`
            : `Còn lại ${formatCurrency(remaining)} trong hạn mức tháng này.`}
        </p>
      </div>

      <div className="claret-card rounded-[30px] p-6">
        <h2 className="text-[20px] font-normal tracking-[-0.4px] text-[var(--ink)]">
          Top{' '}
          <em className="font-serif-accent text-[1.08em] text-[var(--brand)]">
            danh mục
          </em>
        </h2>
        <p className="mt-0.5 text-xs text-[var(--muted)]">
          Chi tiết các khoản chi lớn nhất
        </p>

        {sortedCategories.length === 0 ? (
          <p className="mt-6 text-center text-xs text-[var(--muted)]">
            Chưa có dữ liệu chi tiêu.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {sortedCategories.map(({ meta, amount, percent }) => (
              <div key={meta.id}>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="font-medium text-[var(--ink-2)]">
                      {meta.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="font-semibold text-[var(--ink)]">
                      {formatCurrency(amount)}
                    </span>
                    <span className="w-8 text-right text-[var(--muted)]">
                      {percent}%
                    </span>
                  </div>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--line)]">
                  <div
                    className={`h-full rounded-full ${meta.barClass}`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}
