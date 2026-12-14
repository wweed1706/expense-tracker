import { describe, expect, it } from 'vitest'
import type { DebtItem, Transaction, Wallet } from '../../types/transaction'
import { parseBackupJson } from '../backup'
import {
  buildSixMonthCashflow,
  calcPctDelta,
  computeWalletBalances,
  getMonthKey,
  summarizeDebts,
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

  it('excludes internal transfers from income/expense summaries and cashflow', () => {
    const withTransfer: Transaction[] = [
      ...MOCK_TX.filter((t) => t.date.startsWith('2026-12')),
      {
        id: 't-1',
        title: 'Nạp MoMo',
        amount: 2_500_000,
        type: 'transfer',
        category: 'transfer',
        walletId: 'w-bank',
        toWalletId: 'w-momo',
        date: '2026-12-06',
      },
    ]

    const sum = summarizeTransactions(withTransfer)
    expect(sum.totalIncome).toBe(20_000_000)
    expect(sum.totalExpense).toBe(8_000_000)

    const points = buildSixMonthCashflow(withTransfer, new Date(2026, 11, 1))
    expect(points[5].income).toBe(20_000_000)
    expect(points[5].expense).toBe(8_000_000)
  })

  it('computes per-wallet balances accurately across income, expense, and transfer', () => {
    const wallets: Wallet[] = [
      {
        id: 'w-bank',
        name: 'Ngân hàng',
        type: 'bank',
        initialBalance: 10_000_000,
        color: '#2a6fd6',
        icon: 'landmark',
        isDefault: true,
      },
      {
        id: 'w-momo',
        name: 'MoMo',
        type: 'ewallet',
        initialBalance: 1_000_000,
        color: '#a32048',
        icon: 'smartphone',
      },
    ]

    const txs: Transaction[] = [
      {
        id: '1',
        title: 'Lương',
        amount: 5_000_000,
        type: 'income',
        category: 'salary',
        walletId: 'w-bank',
        date: '2026-12-01',
      },
      {
        id: '2',
        title: 'Chuyển sang MoMo',
        amount: 2_000_000,
        type: 'transfer',
        category: 'transfer',
        walletId: 'w-bank',
        toWalletId: 'w-momo',
        date: '2026-12-02',
      },
      {
        id: '3',
        title: 'Ăn trưa',
        amount: 300_000,
        type: 'expense',
        category: 'food',
        walletId: 'w-momo',
        date: '2026-12-03',
      },
    ]

    const result = computeWalletBalances(wallets, txs)
    expect(result.byId['w-bank'].currentBalance).toBe(13_000_000)
    expect(result.byId['w-momo'].currentBalance).toBe(2_700_000)
    expect(result.totalNetWorth).toBe(15_700_000)
  })

  it('summarizes open, overdue, and settled debts accurately', () => {
    const debts: DebtItem[] = [
      {
        id: 'd1',
        type: 'lend',
        personName: 'Minh',
        amount: 2_000_000,
        paidAmount: 500_000,
        dueDate: '2026-12-10', // overdue
        status: 'open',
      },
      {
        id: 'd2',
        type: 'borrow',
        personName: 'Lan',
        amount: 1_000_000,
        paidAmount: 0,
        dueDate: '2026-12-20',
        status: 'open',
      },
      {
        id: 'd3',
        type: 'lend',
        personName: 'Hùng',
        amount: 500_000,
        paidAmount: 500_000,
        status: 'settled',
      },
    ]

    const sum = summarizeDebts(debts, '2026-12-14')
    expect(sum.totalToReceive).toBe(1_500_000)
    expect(sum.totalToPay).toBe(1_000_000)
    expect(sum.netDebtPosition).toBe(500_000)
    expect(sum.openCount).toBe(2)
    expect(sum.overdueCount).toBe(1)
    expect(sum.settledCount).toBe(1)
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
