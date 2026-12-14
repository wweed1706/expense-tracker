import type { MonthlyCashflowPoint } from '../data/mockData'
import type { DebtItem, Transaction, Wallet } from '../types/transaction'

export interface FinanceSummary {
  balance: number
  totalIncome: number
  totalExpense: number
  incomeCount: number
  expenseCount: number
  savingsRate: number
}

export interface WalletBalanceSummary {
  wallet: Wallet
  currentBalance: number
  totalIn: number
  totalOut: number
  transactionCount: number
}

export function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function summarizeTransactions(list: Transaction[]): FinanceSummary {
  let totalIncome = 0
  let totalExpense = 0
  let incomeCount = 0
  let expenseCount = 0

  for (const tx of list) {
    // Internal transfers do not count toward real income or expense
    if (tx.type === 'transfer') continue
    if (tx.type === 'income') {
      totalIncome += tx.amount
      incomeCount += 1
    } else {
      totalExpense += tx.amount
      expenseCount += 1
    }
  }

  const balance = totalIncome - totalExpense
  const savingsRate =
    totalIncome > 0
      ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100))
      : 0

  return {
    balance,
    totalIncome,
    totalExpense,
    incomeCount,
    expenseCount,
    savingsRate,
  }
}

export function calcPctDelta(current: number, previous: number): number | null {
  if (previous === 0) return null
  return Math.round(((current - previous) / Math.abs(previous)) * 100)
}

export function buildSixMonthCashflow(
  transactions: Transaction[],
  endDate: Date,
): MonthlyCashflowPoint[] {
  const points: MonthlyCashflowPoint[] = []

  for (let offset = -5; offset <= 0; offset += 1) {
    const d = new Date(endDate.getFullYear(), endDate.getMonth() + offset, 1)
    const key = getMonthKey(d)
    let income = 0
    let expense = 0

    for (const tx of transactions) {
      if (tx.type === 'transfer') continue
      if (!tx.date.startsWith(key)) continue
      if (tx.type === 'income') income += tx.amount
      else expense += tx.amount
    }

    points.push({
      monthKey: key,
      month: `T${d.getMonth() + 1}`,
      income,
      expense,
      isSelected: offset === 0,
    })
  }

  return points
}

export function computeWalletBalances(
  wallets: Wallet[],
  transactions: Transaction[],
): {
  items: WalletBalanceSummary[]
  byId: Record<string, WalletBalanceSummary>
  totalNetWorth: number
} {
  const defaultWalletId =
    wallets.find((w) => w.isDefault)?.id ?? wallets[0]?.id

  const map: Record<string, WalletBalanceSummary> = {}
  for (const wallet of wallets) {
    map[wallet.id] = {
      wallet,
      currentBalance: wallet.initialBalance,
      totalIn: 0,
      totalOut: 0,
      transactionCount: 0,
    }
  }

  for (const tx of transactions) {
    const sourceId = tx.walletId && map[tx.walletId] ? tx.walletId : defaultWalletId
    if (!sourceId || !map[sourceId]) continue

    if (tx.type === 'income') {
      map[sourceId].currentBalance += tx.amount
      map[sourceId].totalIn += tx.amount
      map[sourceId].transactionCount += 1
    } else if (tx.type === 'expense') {
      map[sourceId].currentBalance -= tx.amount
      map[sourceId].totalOut += tx.amount
      map[sourceId].transactionCount += 1
    } else if (tx.type === 'transfer') {
      map[sourceId].currentBalance -= tx.amount
      map[sourceId].totalOut += tx.amount
      map[sourceId].transactionCount += 1

      if (tx.toWalletId && map[tx.toWalletId] && tx.toWalletId !== sourceId) {
        map[tx.toWalletId].currentBalance += tx.amount
        map[tx.toWalletId].totalIn += tx.amount
        map[tx.toWalletId].transactionCount += 1
      }
    }
  }

  const items = wallets.map((w) => map[w.id])
  const totalNetWorth = items.reduce((sum, item) => sum + item.currentBalance, 0)

  return { items, byId: map, totalNetWorth }
}

export interface DebtSummary {
  totalToReceive: number
  totalToPay: number
  netDebtPosition: number
  openCount: number
  overdueCount: number
  settledCount: number
}

export function summarizeDebts(
  debts: DebtItem[],
  todayIso: string = new Date().toISOString().slice(0, 10),
): DebtSummary {
  let totalToReceive = 0
  let totalToPay = 0
  let openCount = 0
  let overdueCount = 0
  let settledCount = 0

  for (const debt of debts) {
    const remaining = Math.max(0, debt.amount - debt.paidAmount)
    const isSettled = debt.status === 'settled' || remaining === 0

    if (isSettled) {
      settledCount += 1
      continue
    }

    openCount += 1
    if (debt.type === 'lend') {
      totalToReceive += remaining
    } else {
      totalToPay += remaining
    }

    if (debt.dueDate && debt.dueDate < todayIso) {
      overdueCount += 1
    }
  }

  return {
    totalToReceive,
    totalToPay,
    netDebtPosition: totalToReceive - totalToPay,
    openCount,
    overdueCount,
    settledCount,
  }
}
