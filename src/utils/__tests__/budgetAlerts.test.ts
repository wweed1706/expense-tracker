import { describe, expect, it } from 'vitest'
import { DEFAULT_CATEGORIES } from '../../data/mockData'
import type { Transaction } from '../../types/transaction'
import {
  checkTransactionBudgetImpact,
  computeBudgetAlerts,
} from '../budgetAlerts'

const SAMPLE_MONTH_TX: Transaction[] = [
  {
    id: '1',
    title: 'Ăn uống',
    amount: 2_600_000,
    type: 'expense',
    category: 'food',
    date: '2026-12-05',
  },
  {
    id: '2',
    title: 'Mua sắm',
    amount: 2_200_000,
    type: 'expense',
    category: 'shopping',
    date: '2026-12-08',
  },
  {
    id: '3',
    title: 'Chuyển ví nội bộ',
    amount: 10_000_000,
    type: 'transfer',
    category: 'transfer',
    walletId: 'wallet-bank',
    toWalletId: 'wallet-momo',
    date: '2026-12-09',
  },
]

describe('budgetAlerts', () => {
  it('flags warning (>=80%) and danger (>=100%) categories and ignores transfers', () => {
    const alerts = computeBudgetAlerts(
      SAMPLE_MONTH_TX,
      DEFAULT_CATEGORIES,
      12_000_000,
      { food: 3_000_000, shopping: 2_000_000 },
    )

    // shopping = 110% (danger), food = 87% (warning), monthly = 40% (no alert)
    expect(alerts).toHaveLength(2)
    expect(alerts[0].categoryId).toBe('shopping')
    expect(alerts[0].level).toBe('danger')
    expect(alerts[0].overAmount).toBe(200_000)

    expect(alerts[1].categoryId).toBe('food')
    expect(alerts[1].level).toBe('warning')
  })

  it('triggers impact warning when a new expense crosses 80% or 100%', () => {
    const warn80 = checkTransactionBudgetImpact(
      [
        {
          id: 't1',
          title: 'Ăn trưa',
          amount: 2_100_000,
          type: 'expense',
          category: 'food',
          date: '2026-12-01',
        },
      ],
      {
        title: 'Ăn tối',
        amount: 400_000,
        type: 'expense',
        category: 'food',
        date: '2026-12-10',
      },
      undefined,
      'Ăn uống',
      3_000_000,
    )
    expect(warn80).toContain('83%')

    const warn100 = checkTransactionBudgetImpact(
      [
        {
          id: 't1',
          title: 'Ăn trưa',
          amount: 2_800_000,
          type: 'expense',
          category: 'food',
          date: '2026-12-01',
        },
      ],
      {
        title: 'Tiệc',
        amount: 500_000,
        type: 'expense',
        category: 'food',
        date: '2026-12-10',
      },
      undefined,
      'Ăn uống',
      3_000_000,
    )
    expect(warn100).toContain('110%')
  })
})
