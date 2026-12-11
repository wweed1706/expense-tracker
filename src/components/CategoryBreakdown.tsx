import { Check, Pencil, X } from 'lucide-react'
import { useState } from 'react'
import { getCategoryMeta } from '../data/mockData'
import type { CategoryId, CategoryMeta, Transaction } from '../types/transaction'
import { formatCurrency } from '../utils/format'
import { CurrencyInput } from './CurrencyInput'

interface CategoryBreakdownProps {
  transactions: Transaction[]
  categoryMap: Record<CategoryId, CategoryMeta>
  totalExpense: number
  monthlyBudget: number
  showTopCategories?: boolean
  onUpdateMonthlyBudget: (nextLimit: number) => void
}

export function CategoryBreakdown({
  transactions,
  categoryMap,
  totalExpense,
  monthlyBudget,
  showTopCategories = true,
  onUpdateMonthlyBudget,
}: CategoryBreakdownProps) {
  const [isEditingBudget, setIsEditingBudget] = useState(false)
  const [draftBudget, setDraftBudget] = useState(String(monthlyBudget))

  const budgetPercent =
    monthlyBudget > 0 ? Math.min(100, Math.round((totalExpense / monthlyBudget) * 100)) : 0
  const remaining = monthlyBudget - totalExpense
  const isOverBudget = remaining < 0

  const expenseByCategory = transactions
    .filter((tx) => tx.type === 'expense')
    .reduce<Record<CategoryId, number>>((acc, tx) => {
      acc[tx.category] = (acc[tx.category] ?? 0) + tx.amount
      return acc
    }, {})

  const sortedCategories = Object.entries(expenseByCategory)
    .map(([categoryId, amount]) => ({
      meta: getCategoryMeta(categoryMap, categoryId),
      amount,
      percent: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount)

  const handleOpenEdit = () => {
    setDraftBudget(String(monthlyBudget))
    setIsEditingBudget(true)
  }

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = Number(draftBudget)
    if (parsed > 0) {
      onUpdateMonthlyBudget(parsed)
    }
    setIsEditingBudget(false)
  }

  return (
    <aside className="space-y-4">
      <div className="claret-card rounded-[26px] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
            Ngân sách{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              tháng
            </em>
          </h2>
          <div className="flex items-center gap-2">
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
            {!isEditingBudget && (
              <button
                type="button"
                onClick={handleOpenEdit}
                title="Chỉnh hạn mức tháng"
                aria-label="Chỉnh hạn mức tháng"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--soft)] text-[var(--muted)] transition hover:bg-[var(--soft-3)] hover:text-[var(--ink)]"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {isEditingBudget && (
          <form onSubmit={handleSaveBudget} className="mt-4 flex items-center gap-2">
            <div className="flex-1">
              <CurrencyInput
                value={draftBudget}
                onValueChange={setDraftBudget}
                aria-label="Hạn mức tháng (VND)"
                className="h-9 w-full rounded-full border border-[var(--line-2)] bg-[var(--soft-2)] px-3.5 text-xs font-semibold text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
                autoFocus
              />
            </div>
            <button
              type="submit"
              aria-label="Lưu hạn mức"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--brand)] text-white transition hover:brightness-110"
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsEditingBudget(false)}
              aria-label="Hủy"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--soft)] text-[var(--muted)] transition hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        )}

        <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-[var(--line)]">
          <div
            className={`h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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

      {showTopCategories && (
        <div className="claret-card rounded-[26px] p-4 sm:p-5">
          <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
            Top{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              danh mục
            </em>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Chi tiết các khoản chi lớn nhất
          </p>

          {sortedCategories.length === 0 ? (
            <p className="mt-5 text-center text-xs text-[var(--muted)]">
              Chưa có dữ liệu chi tiêu.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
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
                      className="h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        width: `${percent}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </aside>
  )
}
