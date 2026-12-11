import { Check, Pencil, X } from 'lucide-react'
import { useState } from 'react'
import type { CategoryId, CategoryMeta, Transaction } from '../types/transaction'
import { formatCurrency } from '../utils/format'
import { CategoryIcon } from './CategoryIcon'
import { CurrencyInput } from './CurrencyInput'

interface BudgetGridProps {
  transactions: Transaction[]
  categories: CategoryMeta[]
  categoryBudgets: Record<string, number>
  onUpdateCategoryBudget: (categoryId: CategoryId, nextLimit: number) => void
}

export function BudgetGrid({
  transactions,
  categories,
  categoryBudgets,
  onUpdateCategoryBudget,
}: BudgetGridProps) {
  const [editingId, setEditingId] = useState<CategoryId | null>(null)
  const [draftAmount, setDraftAmount] = useState('')

  const spentByCategory = transactions
    .filter((tx) => tx.type === 'expense')
    .reduce<Record<CategoryId, number>>((acc, tx) => {
      acc[tx.category] = (acc[tx.category] ?? 0) + tx.amount
      return acc
    }, {})

  const expenseCategories = categories.filter((c) => c.type === 'expense')

  const startEdit = (categoryId: CategoryId, currentLimit: number) => {
    setEditingId(categoryId)
    setDraftAmount(String(currentLimit))
  }

  const commitEdit = (e: React.FormEvent, categoryId: CategoryId) => {
    e.preventDefault()
    const parsed = Number(draftAmount)
    if (parsed >= 0) {
      onUpdateCategoryBudget(categoryId, parsed)
    }
    setEditingId(null)
  }

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {expenseCategories.map((meta) => {
        const limit = categoryBudgets[meta.id] ?? 0
        const spent = spentByCategory[meta.id] ?? 0
        const percent = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0
        const over = limit > 0 && spent > limit
        const isEditing = editingId === meta.id

        return (
          <div key={meta.id} className="claret-card claret-card-hover rounded-[26px] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: `${meta.color}22`,
                    color: meta.color,
                  }}
                >
                  <CategoryIcon icon={meta.icon} className="h-[18px] w-[18px]" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-[var(--ink)]">
                    {meta.label}
                  </h3>
                  <p className="text-xs text-[var(--muted)] tabular-nums">
                    {limit > 0 ? `Hạn mức ${formatCurrency(limit)}` : 'Chưa đặt hạn mức'}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {limit > 0 && (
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
                )}
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(meta.id, limit || 1_000_000)}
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
                onSubmit={(e) => commitEdit(e, meta.id)}
                className="mt-3 flex items-center gap-1.5"
              >
                <div className="flex-1">
                  <CurrencyInput
                    value={draftAmount}
                    onValueChange={setDraftAmount}
                    aria-label={`Hạn mức mới cho ${meta.label}`}
                    className="h-8 w-full rounded-full border border-[var(--line-2)] bg-[var(--soft-2)] px-3 text-xs font-semibold text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
                    autoFocus
                  />
                </div>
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
                className="h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `${percent}%`,
                  backgroundColor: over ? 'var(--red)' : meta.color,
                }}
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
                {limit === 0
                  ? 'Bấm bút chì để đặt'
                  : over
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
