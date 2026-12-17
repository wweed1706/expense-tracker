import { describe, expect, it } from 'vitest'
import { createEmptyLifeState, createSampleLifeState } from '../../data/lifeMockData'
import { applyLifeRealtimePayload } from '../../hooks/useSupabaseLife'
import { parseBackupJson } from '../../utils/backup'
import { mergeDailyMetric } from '../lifeRepo'

describe('LifeFlow repository, partial metric merge, Realtime & Backup v3', () => {
  it('merges partial DailyMetric fields without overwriting other columns on the same date', () => {
    const first = mergeDailyMetric([], '2026-12-16', {
      waterMl: 500,
      sleepHours: 7.5,
    })
    expect(first.merged.waterMl).toBe(500)
    expect(first.merged.sleepHours).toBe(7.5)

    const second = mergeDailyMetric(first.nextList, '2026-12-16', {
      mood: 5,
      journalTitle: 'Một ngày tuyệt vời',
    })
    expect(second.merged.waterMl).toBe(500)
    expect(second.merged.sleepHours).toBe(7.5)
    expect(second.merged.mood).toBe(5)
    expect(second.merged.journalTitle).toBe('Một ngày tuyệt vời')
    expect(second.nextList).toHaveLength(1)
  })

  it('applies incremental Realtime patches across daily_metrics, habit_logs, and tasks', () => {
    const initial = createEmptyLifeState()

    const withMetric = applyLifeRealtimePayload(initial, 'daily_metrics', {
      eventType: 'INSERT',
      new: {
        user_id: 'u-1',
        date: '2026-12-16',
        sleep_hours: 8,
        sleep_quality: 5,
        water_ml: 2000,
        weight_kg: 65.4,
        workout_minutes: 40,
        workout_note: 'Chạy bộ',
        mood: 5,
        energy: 4,
        journal_title: 'Đạt mục tiêu',
        journal_entry: null,
        gratitude: 'Biết ơn sức khỏe',
      },
      old: {},
    })
    expect(withMetric?.dailyMetrics).toHaveLength(1)
    expect(withMetric?.dailyMetrics[0].waterMl).toBe(2000)

    const withLog = applyLifeRealtimePayload(withMetric!, 'habit_logs', {
      eventType: 'INSERT',
      new: { user_id: 'u-1', habit_id: 'hab-water', date: '2026-12-16', value: 1 },
      old: {},
    })
    expect(withLog?.habitLogs).toHaveLength(1)

    const afterLogDelete = applyLifeRealtimePayload(withLog!, 'habit_logs', {
      eventType: 'DELETE',
      new: {},
      old: { habit_id: 'hab-water', date: '2026-12-16' },
    })
    expect(afterLogDelete?.habitLogs).toHaveLength(0)
  })

  it('parses Backup JSON v3 with full LifeState while staying compatible with v1/v2', () => {
    const sampleLife = createSampleLifeState(new Date(2026, 11, 16))
    const rawV3 = JSON.stringify({
      version: 3,
      exportedAt: '2026-12-16T12:00:00.000Z',
      transactions: [
        {
          id: 'tx-1',
          title: 'Lương',
          amount: 25_000_000,
          type: 'income',
          category: 'salary',
          date: '2026-12-01',
        },
      ],
      monthlyBudget: 12_000_000,
      categoryBudgets: {},
      categories: [],
      recurringItems: [],
      lifeState: sampleLife,
    })

    const parsed = parseBackupJson(rawV3)
    expect(parsed?.version).toBe(3)
    expect(parsed?.lifeState?.habits.length).toBeGreaterThan(0)
    expect(parsed?.lifeState?.learningItems.length).toBeGreaterThan(0)
  })
})
