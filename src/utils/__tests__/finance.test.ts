import { describe, expect, it } from 'vitest'
import type { Transaction } from '../../types/transaction'
import { parseBackupJson } from '../backup'
import {
  buildSixMonthCashflow,
  calcPctDelta,
  getMonthKey,
  summarizeTransactions,
} from '../finance'

const MOCK_TX: Transaction[] = [
  {
    id: '1',
    title: 'Lương',
    amount: 20_000_000,
    type: 'income',
    category: 'salary',
    date: '2026-12-01',
  },
  {
    id: '2',
    title: 'Tiền nhà',
    amount: 5_000_000,
    type: 'expense',
    category: 'housing',
    date: '2026-12-02',
  },
  {
    id: '3',
    title: 'Ăn uống',
    amount: 3_000_000,
    type: 'expense',
    category: 'food',
    date: '2026-12-05',
  },
  {
    id: '4',
    title: 'Lương T11',
    amount: 18_000_000,
    type: 'income',
    category: 'salary',
    date: '2026-11-01',
  },
]

describe('finance helpers', () => {
  it('computes month key accurately', () => {
    expect(getMonthKey(new Date(2026, 0, 15))).toBe('2026-01')
    expect(getMonthKey(new Date(2026, 11, 1))).toBe('2026-12')
  })

  it('summarizes income, expense, balance, and savings rate', () => {
    const dec = MOCK_TX.filter((t) => t.date.startsWith('2026-12'))
    const sum = summarizeTransactions(dec)
    expect(sum.totalIncome).toBe(20_000_000)
    expect(sum.totalExpense).toBe(8_000_000)
    expect(sum.balance).toBe(12_000_000)
    expect(sum.incomeCount).toBe(1)
    expect(sum.expenseCount).toBe(2)
    expect(sum.savingsRate).toBe(60)
  })

  it('calculates percentage delta and handles zero baseline', () => {
    expect(calcPctDelta(120, 100)).toBe(20)
    expect(calcPctDelta(80, 100)).toBe(-20)
    expect(calcPctDelta(500, 0)).toBeNull()
  })

  it('builds 6-month cashflow ending on selected month', () => {
    const points = buildSixMonthCashflow(MOCK_TX, new Date(2026, 11, 1))
    expect(points).toHaveLength(6)
    expect(points[4].monthKey).toBe('2026-11')
    expect(points[4].income).toBe(18_000_000)
    expect(points[5].monthKey).toBe('2026-12')
    expect(points[5].isSelected).toBe(true)
    expect(points[5].expense).toBe(8_000_000)
  })
})

describe('backup parser', () => {
  it('parses valid JSON backup and filters malformed entries', () => {
    const raw = JSON.stringify({
      version: 1,
      transactions: [MOCK_TX[0], { bad: true }],
      monthlyBudget: 15_000_000,
      categoryBudgets: { food: 3_000_000 },
    })
    const result = parseBackupJson(raw)
    expect(result).not.toBeNull()
    expect(result?.transactions).toHaveLength(1)
    expect(result?.monthlyBudget).toBe(15_000_000)
  })

  it('returns null for invalid JSON', () => {
    expect(parseBackupJson('{invalid')).toBeNull()
    expect(parseBackupJson(JSON.stringify({ hello: 'world' }))).toBeNull()
  })
})
