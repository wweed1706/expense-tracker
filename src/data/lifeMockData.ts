import type {
  DailyMetric,
  FocusSession,
  Habit,
  HabitLog,
  LearningItem,
  LifeGoal,
  LifeState,
  TaskItem,
} from '../types/life'

export function getLocalDateIso(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function offsetDateIso(daysOffset: number, baseDate = new Date()): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate())
  d.setDate(d.getDate() + daysOffset)
  return getLocalDateIso(d)
}

export const DEFAULT_HABITS: Habit[] = [
  {
    id: 'hab-water',
    title: 'Uống đủ 2L nước',
    category: 'health',
    color: '#2a6fd6',
    targetPerWeek: 7,
  },
  {
    id: 'hab-workout',
    title: 'Vận động / Thể thao 30 phút',
    category: 'health',
    color: '#10997a',
    targetPerWeek: 5,
  },
  {
    id: 'hab-reading',
    title: 'Đọc sách 20 trang',
    category: 'learning',
    color: '#8d1c3d',
    targetPerWeek: 6,
  },
  {
    id: 'hab-deepwork',
    title: '90 phút Deep Work không xao nhãng',
    category: 'discipline',
    color: '#7047cf',
    targetPerWeek: 5,
  },
  {
    id: 'hab-journal',
    title: 'Phản tư & biết ơn cuối ngày',
    category: 'mindset',
    color: '#d79211',
    targetPerWeek: 7,
  },
]

export function createEmptyLifeState(): LifeState {
  return {
    habits: DEFAULT_HABITS.map((h) => ({ ...h })),
    habitLogs: [],
    dailyMetrics: [],
    tasks: [],
    focusSessions: [],
    lifeGoals: [],
    learningItems: [],
  }
}

export function createSampleLifeState(baseDate = new Date()): LifeState {
  const today = getLocalDateIso(baseDate)
  const habits = DEFAULT_HABITS.map((h) => ({ ...h }))

  const habitLogs: HabitLog[] = []
  const dailyMetrics: DailyMetric[] = []

  // Populate 14 days of realistic biometrics, reflections & habit streaks
  for (let i = 13; i >= 0; i -= 1) {
    const date = offsetDateIso(-i, baseDate)
    const isLowSleepDay = i === 3 || i === 9
    const sleepHours = isLowSleepDay ? 5.5 : 7 + ((i % 3) * 0.5)
    const mood = isLowSleepDay ? 2 : i % 4 === 0 ? 5 : 4
    const energy = isLowSleepDay ? 2 : i % 3 === 0 ? 5 : 4
    const waterMl = i === 0 ? 1500 : isLowSleepDay ? 1250 : 2000 + (i % 2) * 250
    const workoutMinutes = i % 2 === 0 ? 35 : 0

    dailyMetrics.push({
      date,
      sleepHours,
      sleepQuality: isLowSleepDay ? 2 : 4,
      waterMl,
      weightKg: Number((66.8 - (13 - i) * 0.05).toFixed(1)),
      workoutMinutes,
      workoutNote: workoutMinutes > 0 ? (i % 4 === 0 ? 'Chạy bộ 5km' : 'Tập Gym & Core') : undefined,
      mood,
      energy,
      journalTitle:
        i === 0
          ? 'Tập trung nâng cấp hệ thống cá nhân'
          : isLowSleepDay
            ? 'Hơi thiếu ngủ do thức khuya'
            : 'Một ngày làm việc nhịp nhàng',
      journalEntry:
        i <= 4
          ? 'Giữ được nhịp làm việc sâu vào buổi sáng, hạn chế lướt mạng xã hội và kiểm soát chi tiêu hợp lý.'
          : undefined,
      gratitude:
        i <= 4 ? 'Biết ơn sức khỏe ổn định và sự tập trung cao độ hôm nay.' : undefined,
    })

    for (const h of habits) {
      if (i === 0 && h.id === 'hab-journal') continue
      if (isLowSleepDay && (h.id === 'hab-workout' || h.id === 'hab-reading')) continue
      if (i % 6 === 0 && h.id === 'hab-workout') continue
      habitLogs.push({
        habitId: h.id,
        date,
        value: 1,
      })
    }
  }

  const lifeGoals: LifeGoal[] = [
    {
      id: 'lg-1',
      title: 'Đọc hoàn thành 18 cuốn sách trong năm',
      pillar: 'learning',
      currentValue: 12,
      targetValue: 18,
      unit: 'cuốn',
      deadline: `${baseDate.getFullYear()}-12-31`,
      color: '#8d1c3d',
      status: 'active',
    },
    {
      id: 'lg-2',
      title: 'Tích lũy 100 giờ Deep Work quý này',
      pillar: 'career',
      currentValue: 68,
      targetValue: 100,
      unit: 'giờ',
      deadline: offsetDateIso(30, baseDate),
      color: '#7047cf',
      status: 'active',
    },
    {
      id: 'lg-3',
      title: 'Chạy bộ tổng cộng 120 km',
      pillar: 'health',
      currentValue: 85,
      targetValue: 120,
      unit: 'km',
      deadline: offsetDateIso(25, baseDate),
      color: '#10997a',
      status: 'active',
    },
  ]

  const tasks: TaskItem[] = [
    {
      id: 'tsk-1',
      title: 'Hoàn thành phiên Deep Work sáng (90 phút)',
      priority: 'high',
      status: 'done',
      dueDate: today,
      focusMinutes: 50,
      goalId: 'lg-2',
    },
    {
      id: 'tsk-2',
      title: 'Đọc tiếp chương 6 cuốn Atomic Habits',
      priority: 'medium',
      status: 'todo',
      dueDate: today,
      focusMinutes: 25,
      goalId: 'lg-1',
    },
    {
      id: 'tsk-3',
      title: 'Tập thể lực chiều 30 phút & giãn cơ',
      priority: 'high',
      status: 'todo',
      dueDate: today,
      focusMinutes: 0,
      goalId: 'lg-3',
    },
    {
      id: 'tsk-4',
      title: 'Tổng kết ngân sách & thói quen cuối tuần',
      priority: 'low',
      status: 'todo',
      dueDate: offsetDateIso(2, baseDate),
      focusMinutes: 0,
    },
  ]

  const focusSessions: FocusSession[] = [
    {
      id: 'foc-1',
      taskId: 'tsk-1',
      title: 'Thiết kế kiến trúc hệ thống',
      durationMinutes: 50,
      date: today,
    },
    {
      id: 'foc-2',
      taskId: 'tsk-2',
      title: 'Đọc sách & ghi chú',
      durationMinutes: 25,
      date: offsetDateIso(-1, baseDate),
    },
    {
      id: 'foc-3',
      title: 'Deep Work buổi sáng',
      durationMinutes: 50,
      date: offsetDateIso(-2, baseDate),
    },
  ]

  const learningItems: LearningItem[] = [
    {
      id: 'lrn-1',
      kind: 'book',
      title: 'Atomic Habits — Thay đổi tí hon, hiệu quả bất ngờ',
      authorOrSource: 'James Clear',
      status: 'active',
      progressCurrent: 185,
      progressTarget: 320,
      unit: 'trang',
      studyMinutes: 240,
      rating: 5,
      color: '#8d1c3d',
    },
    {
      id: 'lrn-2',
      kind: 'course',
      title: 'System Design & Distributed Backend Architecture',
      authorOrSource: 'ByteByteGo',
      status: 'active',
      progressCurrent: 14,
      progressTarget: 20,
      unit: 'bài',
      studyMinutes: 420,
      rating: 5,
      color: '#2a6fd6',
    },
    {
      id: 'lrn-3',
      kind: 'skill',
      title: 'Luyện nghe & phản xạ Tiếng Anh chuyên ngành',
      authorOrSource: 'Thực hành mỗi ngày',
      status: 'active',
      progressCurrent: 22,
      progressTarget: 30,
      unit: 'buổi',
      studyMinutes: 330,
      color: '#10997a',
    },
    {
      id: 'lrn-4',
      kind: 'book',
      title: 'Tâm lý học về Tiền (The Psychology of Money)',
      authorOrSource: 'Morgan Housel',
      status: 'completed',
      progressCurrent: 280,
      progressTarget: 280,
      unit: 'trang',
      studyMinutes: 360,
      rating: 5,
      color: '#d79211',
    },
  ]

  return {
    habits,
    habitLogs,
    dailyMetrics,
    tasks,
    focusSessions,
    lifeGoals,
    learningItems,
  }
}
