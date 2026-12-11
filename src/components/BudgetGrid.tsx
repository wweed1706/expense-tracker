import { Check, Pencil, X } from 'lucide-react'
import { useState } from 'react'
import { CATEGORIES } from '../data/mockData'
import type { CategoryId, Transaction } from '../types/transaction'
import { formatCurrency } from '../utils/format'
import { CategoryIcon } from './CategoryIcon'

interface BudgetGridProps {
  transactions: Transaction[]
  categoryBudgets: Partial<Record<CategoryId, number>>
  onUpdateCategoryBudget: (categoryId: CategoryId, nextLimit: number) => void
}

export function BudgetGrid({
  transactions,
  categoryBudgets,
  onUpdateCategoryBudget,
}: BudgetGridProps) {
  const [editingId, setEditingId] = useState<CategoryId | null>(null)
  const [draftAmount, setDraftAmount] = useState('')

  const spentByCategory = transactions
    .filter((tx) => tx.type === 'expense')
    .reduce<Partial<Record<CategoryId, number>>>((acc, tx) => {
      acc[tx.category] = (acc[tx.category] ?? 0) + tx.amount
      return acc
    }, {})

  const entries = Object.entries(categoryBudgets) as [CategoryId, number][]

  const startEdit = (categoryId: CategoryId, currentLimit: number) => {
    setEditingId(categoryId)
    setDraftAmount(String(currentLimit))
  }

  const commitEdit = (e: React.FormEvent, categoryId: CategoryId) => {
    e.preventDefault()
    const parsed = Number(draftAmount)
    if (parsed > 0) {
      onUpdateCategoryBudget(categoryId, parsed)
    }
    setEditingId(null)
  }

  return (
    <section className="grid grid-cols-1 gap-[18px] sm:grid-cols-2 xl:grid-cols-3">
      {entries.map(([categoryId, limit]) => {
        const meta = CATEGORIES[categoryId]
        const spent = spentByCategory[categoryId] ?? 0
        const percent = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0
        const over = spent > limit
        const isEditing = editingId === categoryId

        return (
          <div key={categoryId} className="claret-card claret-card-hover rounded-[30px] p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${meta.bgClass} ${meta.textClass}`}
                >
                  <CategoryIcon category={categoryId} className="h-[18px] w-[18px]" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-[var(--ink)]">
                    {meta.label}
                  </h3>
                  <p className="text-xs text-[var(--muted)] tabular-nums">
                    Hạn mức {formatCurrency(limit)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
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
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(categoryId, limit)}
                    title={`Chỉnh hạn mức ${meta.label}`}
                    aria-label={`Chỉnh hạn mức ${meta.label}`}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--soft)] text-[var(--muted)] transition hover:bg-[var(--soft-3)] hover:text-[var(--ink)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {isEditing && (
              <form
                onSubmit={(e) => commitEdit(e, categoryId)}
                className="mt-3 flex items-center gap-1.5"
              >
                <input
                  type="number"
                  min="50000"
                  step="50000"
                  value={draftAmount}
                  onChange={(e) => setDraftAmount(e.target.value)}
                  aria-label={`Hạn mức mới cho ${meta.label}`}
                  className="h-8 w-full rounded-full border border-[var(--line-2)] bg-[var(--soft-2)] px-3 text-xs font-semibold text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
                  autoFocus
                />
                <button
                  type="submit"
                  aria-label="Lưu"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  aria-label="Hủy"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--soft)] text-[var(--muted)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </form>
            )}

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--line)]">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
