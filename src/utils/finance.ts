import type { MonthlyCashflowPoint } from '../data/mockData'
import type { Transaction } from '../types/transaction'

export interface FinanceSummary {
  balance: number
  totalIncome: number
  totalExpense: number
  incomeCount: number
  expenseCount: number
  savingsRate: number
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
