export type AppPillar =
  | 'hub'
  | 'finance'
  | 'habits'
  | 'health'
  | 'productivity'
  | 'learning'
  | 'journal'
  | 'settings'

export type FinanceSubTab =
  | 'overview'
  | 'wallets'
  | 'transactions'
  | 'debts'
  | 'budgets'
  | 'analytics'

export type HabitCategory = 'health' | 'mindset' | 'learning' | 'discipline'

export interface Habit {
  id: string
  title: string
  category: HabitCategory
  color: string
  targetPerWeek: number // 1..7
  archived?: boolean
}

export interface HabitLog {
  habitId: string
  date: string // YYYY-MM-DD
  value: number // >= 1 means completed
}

export interface DailyMetric {
  date: string // YYYY-MM-DD
  sleepHours?: number
  sleepQuality?: number // 1..5
  waterMl: number
  weightKg?: number
  workoutMinutes: number
  workoutNote?: string
  mood?: number // 1..5
  energy?: number // 1..5
  journalTitle?: string
  journalEntry?: string
  gratitude?: string
}

export type TaskPriority = 'low' | 'medium' | 'high'
export type TaskStatus = 'todo' | 'done'

export interface TaskItem {
  id: string
  title: string
  priority: TaskPriority
  status: TaskStatus
  dueDate?: string // YYYY-MM-DD
  focusMinutes: number
  goalId?: string
  note?: string
}

export interface FocusSession {
  id: string
  taskId?: string
  title: string
  durationMinutes: number
  date: string // YYYY-MM-DD
}

export type LifeGoalPillar = 'health' | 'career' | 'learning' | 'finance' | 'personal'
export type LifeGoalStatus = 'active' | 'completed'

export interface LifeGoal {
  id: string
  title: string
  pillar: LifeGoalPillar
  currentValue: number
  targetValue: number
  unit: string
  deadline?: string // YYYY-MM-DD
  color: string
  status: LifeGoalStatus
}

export type LearningKind = 'book' | 'course' | 'skill'
export type LearningStatus = 'active' | 'completed' | 'wishlist'

export interface LearningItem {
  id: string
  kind: LearningKind
  title: string
  authorOrSource?: string
  status: LearningStatus
  progressCurrent: number
  progressTarget: number
  unit: string // e.g. 'trang' | 'bài' | 'giờ'
  studyMinutes: number
  rating?: number // 1..5
  note?: string
  color: string
}

export interface LifeState {
  habits: Habit[]
  habitLogs: HabitLog[]
  dailyMetrics: DailyMetric[]
  tasks: TaskItem[]
  focusSessions: FocusSession[]
  lifeGoals: LifeGoal[]
  learningItems: LearningItem[]
}

export interface PillarScores {
  finance: number
  habits: number
  health: number
  focus: number
  learning: number
  wellbeing: number
}

export interface HolisticLifeContext {
  lifeScore: number
  pillarScores: PillarScores
  habitsSummary: {
    completedToday: number
    totalActive: number
    weeklyRatePct: number
    topStreak: number
  }
  healthSummary: {
    avgSleep7d: number
    todayWaterMl: number
    weeklyWorkoutMin: number
    latestWeightKg: number | null
  }
  focusSummary: {
    pendingTasks: number
    doneToday: number
    weeklyFocusMin: number
    activeGoals: number
  }
  learningSummary: {
    activeCount: number
    completedCount: number
    weeklyStudyMin: number
  }
  wellbeingSummary: {
    avgMood7d: number
    avgEnergy7d: number
  }
  correlations: string[]
}
