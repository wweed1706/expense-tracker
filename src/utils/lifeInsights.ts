import { getLocalDateIso } from '../data/lifeMockData'
import type {
  DailyMetric,
  Habit,
  HabitLog,
  HolisticLifeContext,
  LifeState,
  PillarScores,
} from '../types/life'
import type { Transaction } from '../types/transaction'
import { formatCompactCurrency } from './format'
import type { InsightSeverity } from './insights'

export interface HabitStreakInfo {
  habitId: string
  currentStreak: number
  bestStreak: number
  completedToday: boolean
  weeklyCount: number
}

export interface HeatmapCell {
  date: string
  completedCount: number
  totalActive: number
  ratio: number
  level: 0 | 1 | 2 | 3 | 4
}

export interface HolisticInsight {
  id: string
  severity: InsightSeverity
  pillar: 'cross' | 'habits' | 'health' | 'focus' | 'learning' | 'wellbeing' | 'finance'
  title: string
  detail: string
  metric?: string
}

export interface HolisticLifeReport {
  lifeScore: number
  lifeLabel: string
  pillarScores: PillarScores
  habitStreaks: Record<string, HabitStreakInfo>
  heatmap: HeatmapCell[]
  todayMetric: DailyMetric
  insights: HolisticInsight[]
  aiContext: HolisticLifeContext
}

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  dt.setDate(dt.getDate() + deltaDays)
  return getLocalDateIso(dt)
}

export function computeHabitStreak(
  habitId: string,
  habitLogs: HabitLog[],
  todayIso = getLocalDateIso(),
): HabitStreakInfo {
  const completedDates = new Set<string>()
  for (const log of habitLogs) {
    if (log.habitId === habitId && log.value > 0) {
      completedDates.add(log.date)
    }
  }

  const completedToday = completedDates.has(todayIso)

  // Current streak: count consecutive days ending today (or yesterday if today isn't checked yet)
  let currentStreak = 0
  let cursor = completedToday ? todayIso : shiftIsoDate(todayIso, -1)
  while (completedDates.has(cursor)) {
    currentStreak += 1
    cursor = shiftIsoDate(cursor, -1)
  }

  // Best streak across all recorded dates
  const sortedDates = Array.from(completedDates).sort()
  let bestStreak = 0
  let run = 0
  let prevDate: string | null = null
  for (const dt of sortedDates) {
    if (prevDate && shiftIsoDate(prevDate, 1) === dt) {
      run += 1
    } else {
      run = 1
    }
    if (run > bestStreak) bestStreak = run
    prevDate = dt
  }

  let weeklyCount = 0
  for (let i = 0; i < 7; i += 1) {
    if (completedDates.has(shiftIsoDate(todayIso, -i))) {
      weeklyCount += 1
    }
  }

  return {
    habitId,
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    completedToday,
    weeklyCount,
  }
}

export function buildHabitHeatmap(
  habits: Habit[],
  habitLogs: HabitLog[],
  todayIso = getLocalDateIso(),
  days = 84,
): HeatmapCell[] {
  const activeHabits = habits.filter((h) => !h.archived)
  const activeIds = new Set(activeHabits.map((h) => h.id))
  const totalActive = activeHabits.length

  const countsByDate: Record<string, number> = {}
  for (const log of habitLogs) {
    if (log.value > 0 && activeIds.has(log.habitId)) {
      countsByDate[log.date] = (countsByDate[log.date] ?? 0) + 1
    }
  }

  const cells: HeatmapCell[] = []
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = shiftIsoDate(todayIso, -i)
    const completedCount = countsByDate[date] ?? 0
    const ratio = totalActive > 0 ? Math.min(1, completedCount / totalActive) : 0
    let level: 0 | 1 | 2 | 3 | 4 = 0
    if (ratio >= 0.85) level = 4
    else if (ratio >= 0.6) level = 3
    else if (ratio >= 0.35) level = 2
    else if (ratio > 0) level = 1

    cells.push({
      date,
      completedCount,
      totalActive,
      ratio,
      level,
    })
  }

  return cells
}

export function buildHolisticLifeReport(params: {
  lifeState: LifeState
  transactions: Transaction[]
  financeHealthScore: number
  todayIso?: string
}): HolisticLifeReport {
  const todayIso = params.todayIso ?? getLocalDateIso()
  const { lifeState, transactions, financeHealthScore } = params

  const activeHabits = lifeState.habits.filter((h) => !h.archived)
  const habitStreaks: Record<string, HabitStreakInfo> = {}
  let completedToday = 0
  let weeklyCompletedTotal = 0
  let weeklyTargetTotal = 0
  let topStreak = 0

  for (const h of activeHabits) {
    const info = computeHabitStreak(h.id, lifeState.habitLogs, todayIso)
    habitStreaks[h.id] = info
    if (info.completedToday) completedToday += 1
    weeklyCompletedTotal += Math.min(info.weeklyCount, h.targetPerWeek)
    weeklyTargetTotal += h.targetPerWeek
    if (info.currentStreak > topStreak) topStreak = info.currentStreak
  }

  const todayHabitPct =
    activeHabits.length > 0 ? Math.round((completedToday / activeHabits.length) * 100) : 60
  const weeklyRatePct =
    weeklyTargetTotal > 0
      ? Math.min(100, Math.round((weeklyCompletedTotal / weeklyTargetTotal) * 100))
      : 60
  const habitsScore =
    lifeState.habitLogs.length === 0
      ? 55
      : Math.round(weeklyRatePct * 0.65 + todayHabitPct * 0.35)

  // Daily Metrics Lookup & 7-Day Health / Wellbeing Aggregates
  const metricByDate: Record<string, DailyMetric> = {}
  for (const m of lifeState.dailyMetrics) {
    metricByDate[m.date] = m
  }

  const todayMetric: DailyMetric = metricByDate[todayIso] ?? {
    date: todayIso,
    waterMl: 0,
    workoutMinutes: 0,
  }

  const last7Dates = Array.from({ length: 7 }, (_, idx) => shiftIsoDate(todayIso, -idx))
  let sleepSum = 0
  let sleepCount = 0
  let water7dSum = 0
  let water7dDays = 0
  let weeklyWorkoutMin = 0
  let moodSum = 0
  let moodCount = 0
  let energySum = 0
  let energyCount = 0
  let journalDays7d = 0

  for (const dt of last7Dates) {
    const m = metricByDate[dt]
    if (!m) continue
    if (typeof m.sleepHours === 'number' && m.sleepHours > 0) {
      sleepSum += m.sleepHours
      sleepCount += 1
    }
    if (m.waterMl > 0) {
      water7dSum += m.waterMl
      water7dDays += 1
    }
    weeklyWorkoutMin += m.workoutMinutes || 0
    if (typeof m.mood === 'number') {
      moodSum += m.mood
      moodCount += 1
    }
    if (typeof m.energy === 'number') {
      energySum += m.energy
      energyCount += 1
    }
    if (m.journalEntry?.trim() || m.gratitude?.trim() || m.journalTitle?.trim()) {
      journalDays7d += 1
    }
  }

  const avgSleep7d = sleepCount > 0 ? Number((sleepSum / sleepCount).toFixed(1)) : 0
  const avgWaterActive = water7dDays > 0 ? water7dSum / water7dDays : todayMetric.waterMl
  const latestWeightRow = lifeState.dailyMetrics
    .filter((m) => typeof m.weightKg === 'number' && m.weightKg > 0)
    .sort((a, b) => b.date.localeCompare(a.date))[0]
  const latestWeightKg = latestWeightRow?.weightKg ?? null

  // Health Score (Sleep 40% + Hydration 30% + Exercise 30%)
  const sleepSub =
    sleepCount === 0
      ? 55
      : avgSleep7d >= 7 && avgSleep7d <= 8.8
        ? 95
        : avgSleep7d >= 6.3
          ? 75
          : 48
  const waterSub =
    water7dDays === 0 && todayMetric.waterMl === 0
      ? 50
      : Math.min(100, Math.round((avgWaterActive / 2000) * 100))
  const workoutSub =
    weeklyWorkoutMin === 0 && lifeState.dailyMetrics.length === 0
      ? 50
      : Math.min(100, Math.round((weeklyWorkoutMin / 150) * 100))
  const healthScore = Math.max(20, Math.min(100, Math.round(sleepSub * 0.4 + waterSub * 0.3 + workoutSub * 0.3)))

  // Focus & Productivity Score
  const pendingTasks = lifeState.tasks.filter((t) => t.status === 'todo').length
  const doneTasks = lifeState.tasks.filter((t) => t.status === 'done').length
  const doneToday = lifeState.tasks.filter(
    (t) => t.status === 'done' && (!t.dueDate || t.dueDate === todayIso),
  ).length
  const last7Set = new Set(last7Dates)
  const weeklyFocusMin = lifeState.focusSessions
    .filter((s) => last7Set.has(s.date))
    .reduce((acc, s) => acc + s.durationMinutes, 0)
  const activeGoals = lifeState.lifeGoals.filter((g) => g.status === 'active')
  const avgGoalPct =
    activeGoals.length > 0
      ? activeGoals.reduce(
          (acc, g) => acc + Math.min(1, g.currentValue / Math.max(1, g.targetValue)),
          0,
        ) / activeGoals.length
      : 0.55

  const totalTasks = pendingTasks + doneTasks
  const taskRatio = totalTasks > 0 ? doneTasks / totalTasks : 0.55
  const focusMinRatio =
    weeklyFocusMin > 0 ? Math.min(1, weeklyFocusMin / 240) : totalTasks > 0 ? 0.4 : 0.55
  const focusScore = Math.max(
    25,
    Math.min(100, Math.round(taskRatio * 40 + focusMinRatio * 35 + avgGoalPct * 25)),
  )

  // Learning Score
  const activeLearning = lifeState.learningItems.filter((i) => i.status === 'active')
  const completedLearning = lifeState.learningItems.filter((i) => i.status === 'completed')
  const totalStudyMin = lifeState.learningItems.reduce((acc, i) => acc + i.studyMinutes, 0)
  const learningProgressAvg =
    activeLearning.length > 0
      ? activeLearning.reduce(
          (acc, i) => acc + Math.min(1, i.progressCurrent / Math.max(1, i.progressTarget)),
          0,
        ) / activeLearning.length
      : completedLearning.length > 0
        ? 0.85
        : 0.55
  const learningScore =
    lifeState.learningItems.length === 0
      ? 55
      : Math.max(
          30,
          Math.min(
            100,
            Math.round(
              learningProgressAvg * 60 +
                Math.min(1, (completedLearning.length * 120 + totalStudyMin) / 600) * 40,
            ),
          ),
        )

  // Wellbeing Score (Mood + Energy + Reflection)
  const avgMood7d = moodCount > 0 ? Number((moodSum / moodCount).toFixed(1)) : 0
  const avgEnergy7d = energyCount > 0 ? Number((energySum / energyCount).toFixed(1)) : 0
  const moodSub = moodCount > 0 ? (avgMood7d / 5) * 100 : 60
  const energySub = energyCount > 0 ? (avgEnergy7d / 5) * 100 : 60
  const journalSub =
    lifeState.dailyMetrics.length === 0
      ? 55
      : Math.min(100, Math.round((journalDays7d / 5) * 100))
  const wellbeingScore = Math.max(
    20,
    Math.min(100, Math.round(moodSub * 0.4 + energySub * 0.35 + journalSub * 0.25)),
  )

  const pillarScores: PillarScores = {
    finance: Math.max(15, Math.min(100, Math.round(financeHealthScore))),
    habits: habitsScore,
    health: healthScore,
    focus: focusScore,
    learning: learningScore,
    wellbeing: wellbeingScore,
  }

  const lifeScore = Math.round(
    (pillarScores.finance +
      pillarScores.habits +
      pillarScores.health +
      pillarScores.focus +
      pillarScores.learning +
      pillarScores.wellbeing) /
      6,
  )

  const lifeLabel =
    lifeScore >= 80
      ? 'Thăng hoa'
      : lifeScore >= 65
        ? 'Cân bằng'
        : lifeScore >= 50
          ? 'Đang vào nhịp'
          : 'Cần nạp năng lượng'

  // --- Cross-Domain Correlations & Actionable Insights ---
  const insights: HolisticInsight[] = []
  const correlationTexts: string[] = []

  // 1. Cross-correlation: Sleep / Mood vs Daily Expense
  const expenseByDate: Record<string, number> = {}
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue
    expenseByDate[tx.date] = (expenseByDate[tx.date] ?? 0) + tx.amount
  }

  let strainedSpendSum = 0
  let strainedDays = 0
  let balancedSpendSum = 0
  let balancedDays = 0

  for (const m of lifeState.dailyMetrics) {
    const daySpend = expenseByDate[m.date]
    if (daySpend === undefined) continue
    const isStrained =
      (typeof m.sleepHours === 'number' && m.sleepHours < 6.3) ||
      (typeof m.mood === 'number' && m.mood <= 2)
    const isBalanced =
      (typeof m.sleepHours === 'number' && m.sleepHours >= 7) ||
      (typeof m.mood === 'number' && m.mood >= 4)

    if (isStrained) {
      strainedSpendSum += daySpend
      strainedDays += 1
    } else if (isBalanced) {
      balancedSpendSum += daySpend
      balancedDays += 1
    }
  }

  if (strainedDays >= 1 && balancedDays >= 1) {
    const avgStrained = strainedSpendSum / strainedDays
    const avgBalanced = balancedSpendSum / balancedDays
    if (avgBalanced > 0 && avgStrained > avgBalanced * 1.2) {
      const diffPct = Math.round(((avgStrained - avgBalanced) / avgBalanced) * 100)
      const msg = `Những ngày thiếu ngủ (<6.3h) hoặc tâm trạng thấp, bạn chi tiêu cao hơn trung bình +${diffPct}% (${formatCompactCurrency(avgStrained)} vs ${formatCompactCurrency(avgBalanced)}/ngày).`
      correlationTexts.push(msg)
      insights.push({
        id: 'corr-sleep-spend',
        severity: 'warning',
        pillar: 'cross',
        title: `Thiếu ngủ / tụt mood làm tăng chi tiêu +${diffPct}%`,
        detail: msg,
        metric: `+${diffPct}%`,
      })
    }
  }

  // 2. Habit Streak / Discipline Momentum
  if (topStreak >= 3) {
    const bestHabit = activeHabits.find((h) => habitStreaks[h.id]?.currentStreak === topStreak)
    const msg = `Bạn đang giữ chuỗi ${topStreak} ngày liên tiếp cho "${bestHabit?.title ?? 'thói quen cốt lõi'}" (tỷ lệ tuần đạt ${weeklyRatePct}%).`
    correlationTexts.push(msg)
    insights.push({
      id: 'habit-streak',
      severity: 'positive',
      pillar: 'habits',
      title: `Chuỗi kỷ luật ${topStreak} ngày liên tiếp`,
      detail: msg,
      metric: `${topStreak} ngày`,
    })
  } else if (activeHabits.length > 0 && completedToday < activeHabits.length) {
    const remaining = activeHabits.length - completedToday
    insights.push({
      id: 'habit-today-nudge',
      severity: 'info',
      pillar: 'habits',
      title: `Còn ${remaining} thói quen hôm nay chưa hoàn thành`,
      detail: `Đánh dấu nhanh ngay trên Life Hub để duy trì chuỗi kỷ luật tuần (${weeklyRatePct}%).`,
      metric: `${completedToday}/${activeHabits.length}`,
    })
  }

  // 3. Sleep & Hydration Vital Check
  if (sleepCount >= 2 && avgSleep7d < 6.5) {
    const msg = `Giấc ngủ trung bình 7 ngày qua chỉ đạt ${avgSleep7d}h/đêm (khuyến nghị 7–8h). Ưu tiên ngủ sớm tối nay để phục hồi năng lượng.`
    correlationTexts.push(msg)
    insights.push({
      id: 'health-sleep-low',
      severity: 'warning',
      pillar: 'health',
      title: `Giấc ngủ 7 ngày đang thấp (${avgSleep7d}h/đêm)`,
      detail: msg,
      metric: `${avgSleep7d}h`,
    })
  } else if (todayMetric.waterMl < 1500) {
    insights.push({
      id: 'health-water-nudge',
      severity: 'info',
      pillar: 'health',
      title: `Hôm nay đã uống ${todayMetric.waterMl} / 2.000 ml nước`,
      detail: 'Bấm nút +250ml trên trạm nước nhanh để giữ sự tỉnh táo cho phiên làm việc tiếp theo.',
      metric: `${Math.round((todayMetric.waterMl / 2000) * 100)}%`,
    })
  }

  // 4. Learning / Book Finishing Nudge
  if (activeLearning.length > 0) {
    const closest = activeLearning
      .slice()
      .sort(
        (a, b) =>
          b.progressCurrent / Math.max(1, b.progressTarget) -
          a.progressCurrent / Math.max(1, a.progressTarget),
      )[0]
    if (closest) {
      const pct = Math.min(
        100,
        Math.round((closest.progressCurrent / Math.max(1, closest.progressTarget)) * 100),
      )
      const left = Math.max(0, closest.progressTarget - closest.progressCurrent)
      insights.push({
        id: 'learning-closest',
        severity: pct >= 70 ? 'positive' : 'info',
        pillar: 'learning',
        title: `"${closest.title}" đã đạt ${pct}%`,
        detail: `Còn ${left} ${closest.unit} nữa là hoàn thành mục học tập này.`,
        metric: `${pct}%`,
      })
    }
  }

  const heatmap = buildHabitHeatmap(lifeState.habits, lifeState.habitLogs, todayIso, 84)

  const aiContext: HolisticLifeContext = {
    lifeScore,
    pillarScores,
    habitsSummary: {
      completedToday,
      totalActive: activeHabits.length,
      weeklyRatePct,
      topStreak,
    },
    healthSummary: {
      avgSleep7d,
      todayWaterMl: todayMetric.waterMl,
      weeklyWorkoutMin,
      latestWeightKg,
    },
    focusSummary: {
      pendingTasks,
      doneToday,
      weeklyFocusMin,
      activeGoals: activeGoals.length,
    },
    learningSummary: {
      activeCount: activeLearning.length,
      completedCount: completedLearning.length,
      weeklyStudyMin: totalStudyMin,
    },
    wellbeingSummary: {
      avgMood7d,
      avgEnergy7d,
    },
    correlations: correlationTexts,
  }

  return {
    lifeScore,
    lifeLabel,
    pillarScores,
    habitStreaks,
    heatmap,
    todayMetric,
    insights: insights.slice(0, 4),
    aiContext,
  }
}
