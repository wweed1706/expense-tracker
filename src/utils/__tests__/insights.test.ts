import { describe, expect, it } from 'vitest'
import { buildCategoryMap, DEFAULT_CATEGORIES } from '../../data/mockData'
import type { SavingsGoal, Transaction } from '../../types/transaction'
import { buildSmartCoachReport } from '../insights'

const CATEGORY_MAP = buildCategoryMap(DEFAULT_CATEGORIES)

describe('buildSmartCoachReport', () => {
  it('detects category spending spike vs 3-month average and forecasts savings goal', () => {
    const txs: Transaction[] = [
      // Historical 3 months: food = 2,000,000 each
      {
        id: 'h1',
        title: 'Lương T9',
        amount: 20_000_000,
        type: 'income',
        category: 'salary',
        date: '2026-09-01',
      },
      {
        id: 'h2',
        title: 'Ăn T9',
        amount: 2_000_000,
        type: 'expense',
        category: 'food',
        date: '2026-09-10',
      },
      {
        id: 'h3',
        title: 'Lương T10',
        amount: 20_000_000,
        type: 'income',
        category: 'salary',
        date: '2026-10-01',
      },
      {
        id: 'h4',
        title: 'Ăn T10',
        amount: 2_000_000,
        type: 'expense',
        category: 'food',
        date: '2026-10-10',
      },
      {
        id: 'h5',
        title: 'Lương T11',
        amount: 20_000_000,
        type: 'income',
        category: 'salary',
        date: '2026-11-01',
      },
      {
        id: 'h6',
        title: 'Ăn T11',
        amount: 2_000_000,
        type: 'expense',
        category: 'food',
        date: '2026-11-10',
      },
      // Current month T12: food spikes to 3,200,000 (+60%)
      {
        id: 'c1',
        title: 'Lương T12',
        amount: 20_000_000,
        type: 'income',
        category: 'salary',
        date: '2026-12-01',
      },
      {
        id: 'c2',
        title: 'Ăn uống T12',
        amount: 3_200_000,
        type: 'expense',
        category: 'food',
        date: '2026-12-05',
      },
    ]

    const goals: SavingsGoal[] = [
      {
        id: 'g1',
        title: 'Quỹ khẩn cấp',
        targetAmount: 50_000_000,
        savedAmount: 15_000_000,
        color: '#a32048',
      },
    ]

    const report = buildSmartCoachReport(
      txs,
      new Date(2026, 11, 1),
      CATEGORY_MAP,
      12_000_000,
      goals,
    )

    expect(report.healthScore).toBeGreaterThanOrEqual(80)
    expect(report.insights.some((i) => i.id === 'cat-spike')).toBe(true)
    expect(report.insights.some((i) => i.id === 'goal-forecast')).toBe(true)
  })
})
