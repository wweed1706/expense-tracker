import { describe, expect, it } from 'vitest'
import { createEmptyLifeState } from '../../data/lifeMockData'
import type { Transaction } from '../../types/transaction'
import {
  buildHabitHeatmap,
  buildHolisticLifeReport,
  computeHabitStreak,
} from '../lifeInsights'

describe('LifeFlow holistic scoring, streaks, heatmap & correlations', () => {
  it('computes currentStreak, bestStreak, and weeklyCount accurately', () => {
    const logs = [
      { habitId: 'h1', date: '2026-12-16', value: 1 },
      { habitId: 'h1', date: '2026-12-15', value: 1 },
      { habitId: 'h1', date: '2026-12-14', value: 1 },
      // gap on 13th
      { habitId: 'h1', date: '2026-12-05', value: 1 },
      { habitId: 'h1', date: '2026-12-04', value: 1 },
      { habitId: 'h1', date: '2026-12-03', value: 1 },
      { habitId: 'h1', date: '2026-12-02', value: 1 },
    ]

    const info = computeHabitStreak('h1', logs, '2026-12-16')
    expect(info.completedToday).toBe(true)
    expect(info.currentStreak).toBe(3)
    expect(info.bestStreak).toBe(4)
    expect(info.weeklyCount).toBe(3)
  })

  it('builds an 84-day GitHub-style heatmap with accurate intensity levels', () => {
    const habits = [
      {
        id: 'h1',
        title: 'Đọc sách',
        category: 'learning' as const,
        color: '#8d1c3d',
        targetPerWeek: 7,
      },
      {
        id: 'h2',
        title: 'Chạy bộ',
        category: 'health' as const,
        color: '#10997a',
        targetPerWeek: 5,
      },
    ]
    const logs = [
      { habitId: 'h1', date: '2026-12-16', value: 1 },
      { habitId: 'h2', date: '2026-12-16', value: 1 },
      { habitId: 'h1', date: '2026-12-15', value: 1 },
    ]

    const cells = buildHabitHeatmap(habits, logs, '2026-12-16', 84)
    expect(cells).toHaveLength(84)
    expect(cells[83].date).toBe('2026-12-16')
    expect(cells[83].level).toBe(4) // 2/2 = 100%
    expect(cells[82].date).toBe('2026-12-15')
    expect(cells[82].level).toBe(2) // 1/2 = 50%
  })

  it('detects cross-domain correlation when low sleep/mood days drive higher spending', () => {
    const base = createEmptyLifeState()
    const state = {
      ...base,
      dailyMetrics: [
        { date: '2026-12-15', sleepHours: 5.0, mood: 2, waterMl: 1200, workoutMinutes: 0 },
        { date: '2026-12-14', sleepHours: 7.5, mood: 4, waterMl: 2000, workoutMinutes: 30 },
      ],
    }
    const transactions: Transaction[] = [
      {
        id: 'tx-1',
        title: 'Mua sắm giải khuây',
        amount: 900_000,
        type: 'expense',
        category: 'shopping',
        date: '2026-12-15',
      },
      {
        id: 'tx-2',
        title: 'Ăn trưa',
        amount: 200_000,
        type: 'expense',
        category: 'food',
        date: '2026-12-14',
      },
    ]

    const report = buildHolisticLifeReport({
      lifeState: state,
      transactions,
      financeHealthScore: 78,
      todayIso: '2026-12-16',
    })

    expect(report.lifeScore).toBeGreaterThanOrEqual(20)
    expect(report.lifeScore).toBeLessThanOrEqual(100)
    expect(report.insights.some((i) => i.id === 'corr-sleep-spend')).toBe(true)
    expect(report.aiContext.correlations.length).toBeGreaterThan(0)
  })
})
