import type { CategoryId, CategoryMeta, Transaction } from '../types/transaction'
import { formatCompactCurrency } from './format'

export type BudgetAlertLevel = 'warning' | 'danger'

export interface BudgetAlertItem {
  id: string
  categoryId: CategoryId | 'monthly'
  label: string
  spent: number
  limit: number
  usedPct: number
  level: BudgetAlertLevel
  overAmount: number
}

export function computeBudgetAlerts(
  monthlyTransactions: Transaction[],
  categories: CategoryMeta[],
  monthlyBudget: number,
  categoryBudgets: Record<string, number>,
): BudgetAlertItem[] {
  let totalExpense = 0
  const spentByCat: Record<string, number> = {}

  for (const tx of monthlyTransactions) {
    if (tx.type !== 'expense') continue
    totalExpense += tx.amount
    spentByCat[tx.category] = (spentByCat[tx.category] ?? 0) + tx.amount
  }

  const alerts: BudgetAlertItem[] = []

  if (monthlyBudget > 0 && totalExpense > 0) {
    const usedPct = Math.round((totalExpense / monthlyBudget) * 100)
    if (usedPct >= 80) {
      alerts.push({
        id: 'alert-monthly',
        categoryId: 'monthly',
        label: 'Ngân sách tháng',
        spent: totalExpense,
        limit: monthlyBudget,
        usedPct,
        level: usedPct >= 100 ? 'danger' : 'warning',
        overAmount: Math.max(0, totalExpense - monthlyBudget),
      })
    }
  }

  for (const cat of categories) {
    if (cat.type !== 'expense') continue
    const limit = categoryBudgets[cat.id] ?? 0
    if (limit <= 0) continue
    const spent = spentByCat[cat.id] ?? 0
    if (spent <= 0) continue
    const usedPct = Math.round((spent / limit) * 100)
    if (usedPct >= 80) {
      alerts.push({
        id: `alert-${cat.id}`,
        categoryId: cat.id,
        label: cat.label,
        spent,
        limit,
        usedPct,
        level: usedPct >= 100 ? 'danger' : 'warning',
        overAmount: Math.max(0, spent - limit),
      })
    }
  }

  return alerts.sort((a, b) => {
    if (a.level !== b.level) return a.level === 'danger' ? -1 : 1
    return b.usedPct - a.usedPct
  })
}

export function checkTransactionBudgetImpact(
  existingMonthTransactions: Transaction[],
  incomingTx: Omit<Transaction, 'id'>,
  editingId: string | undefined,
  categoryLabel: string,
  categoryLimit: number,
): string | null {
  if (incomingTx.type !== 'expense' || categoryLimit <= 0) return null

  const prevSpent = existingMonthTransactions
    .filter(
      (tx) =>
        tx.type === 'expense' &&
        tx.category === incomingTx.category &&
        tx.id !== editingId,
    )
    .reduce((sum, tx) => sum + tx.amount, 0)

  const prevPct = Math.round((prevSpent / categoryLimit) * 100)
  const nextSpent = prevSpent + incomingTx.amount
  const nextPct = Math.round((nextSpent / categoryLimit) * 100)

  if (nextPct >= 100 && prevPct < 100) {
    const over = nextSpent - categoryLimit
    return `Cảnh báo: "${categoryLabel}" đã vượt hạn mức tháng (${nextPct}%${over > 0 ? `, vượt ${formatCompactCurrency(over)}` : ''})!`
  }

  if (nextPct >= 80 && prevPct < 80) {
    return `Lưu ý: "${categoryLabel}" đã dùng ${nextPct}% ngân sách tháng (${formatCompactCurrency(nextSpent)} / ${formatCompactCurrency(categoryLimit)}).`
  }

  return null
}
