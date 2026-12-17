import { getCategoryMeta } from '../data/mockData'
import type {
  AppBackupData,
  CategoryId,
  CategoryMeta,
  Transaction,
  Wallet,
} from '../types/transaction'

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function escapeCsvCell(value: string | number): string {
  const str = String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function exportTransactionsToCsv(
  transactions: Transaction[],
  categoryMap: Record<CategoryId, CategoryMeta>,
  walletMap: Record<string, Wallet> = {},
  filename = `expense-tracker-${new Date().toISOString().slice(0, 10)}.csv`,
) {
  const headers = [
    'Ngày',
    'Tiêu đề',
    'Loại',
    'Danh mục',
    'Ví nguồn',
    'Ví đích',
    'Số tiền (VND)',
    'Ghi chú',
  ]
  const rows = transactions
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((tx) => {
      const cat =
        tx.type === 'transfer'
          ? 'Chuyển ví'
          : getCategoryMeta(categoryMap, tx.category).label
      const sourceWallet = tx.walletId ? (walletMap[tx.walletId]?.name ?? '') : ''
      const destWallet = tx.toWalletId ? (walletMap[tx.toWalletId]?.name ?? '') : ''
      const typeLabel =
        tx.type === 'income'
          ? 'Thu nhập'
          : tx.type === 'transfer'
            ? 'Chuyển ví'
            : 'Chi tiêu'
      const signedAmount =
        tx.type === 'income'
          ? tx.amount
          : tx.type === 'transfer'
            ? tx.amount
            : -tx.amount

      return [
        tx.date,
        tx.title,
        typeLabel,
        cat,
        sourceWallet,
        destWallet,
        signedAmount,
        tx.note ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    })

  // Prepend UTF-8 BOM so Microsoft Excel displays Vietnamese characters cleanly
  const csvContent = `\uFEFF${[headers.join(','), ...rows].join('\r\n')}`
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  triggerDownload(blob, filename)
}

export function exportAppBackupToJson(
  data: Omit<AppBackupData, 'version' | 'exportedAt'>,
  filename = `lifeflow-backup-${new Date().toISOString().slice(0, 10)}.json`,
) {
  const payload: AppBackupData = {
    version: 3,
    exportedAt: new Date().toISOString(),
    ...data,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  })
  triggerDownload(blob, filename)
}

export function parseBackupJson(rawText: string): AppBackupData | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<AppBackupData>
    if (!parsed || typeof parsed !== 'object') return null
    if (!Array.isArray(parsed.transactions)) return null

    const validTransactions = parsed.transactions.filter(
      (tx): tx is Transaction =>
        Boolean(tx) &&
        typeof tx.id === 'string' &&
        typeof tx.title === 'string' &&
        typeof tx.amount === 'number' &&
        (tx.type === 'income' || tx.type === 'expense' || tx.type === 'transfer') &&
        typeof tx.category === 'string' &&
        typeof tx.date === 'string',
    )

    const validWallets = Array.isArray(parsed.wallets)
      ? parsed.wallets.filter(
          (w): w is Wallet =>
            Boolean(w) &&
            typeof w.id === 'string' &&
            typeof w.name === 'string' &&
            typeof w.initialBalance === 'number',
        )
      : undefined

    const rawLife = parsed.lifeState
    const validLifeState =
      rawLife && typeof rawLife === 'object'
        ? {
            habits: Array.isArray(rawLife.habits) ? rawLife.habits : [],
            habitLogs: Array.isArray(rawLife.habitLogs) ? rawLife.habitLogs : [],
            dailyMetrics: Array.isArray(rawLife.dailyMetrics) ? rawLife.dailyMetrics : [],
            tasks: Array.isArray(rawLife.tasks) ? rawLife.tasks : [],
            focusSessions: Array.isArray(rawLife.focusSessions)
              ? rawLife.focusSessions
              : [],
            lifeGoals: Array.isArray(rawLife.lifeGoals) ? rawLife.lifeGoals : [],
            learningItems: Array.isArray(rawLife.learningItems)
              ? rawLife.learningItems
              : [],
          }
        : undefined

    return {
      version: parsed.version === 3 ? 3 : parsed.version === 2 ? 2 : 1,
      exportedAt: parsed.exportedAt ?? new Date().toISOString(),
      wallets: validWallets && validWallets.length > 0 ? validWallets : undefined,
      transactions: validTransactions,
      monthlyBudget:
        typeof parsed.monthlyBudget === 'number' && parsed.monthlyBudget > 0
          ? parsed.monthlyBudget
          : 12_000_000,
      categoryBudgets:
        parsed.categoryBudgets && typeof parsed.categoryBudgets === 'object'
          ? parsed.categoryBudgets
          : {},
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      recurringItems: Array.isArray(parsed.recurringItems)
        ? parsed.recurringItems
        : [],
      savingsGoals: Array.isArray(parsed.savingsGoals)
        ? parsed.savingsGoals
        : undefined,
      debts: Array.isArray(parsed.debts) ? parsed.debts : undefined,
      lifeState: validLifeState,
    }
  } catch {
    return null
  }
}
