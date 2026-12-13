import { getCategoryMeta } from '../data/mockData'
import type {
  CategoryId,
  CategoryMeta,
  SavingsGoal,
  Transaction,
} from '../types/transaction'
import { getMonthKey, summarizeTransactions } from './finance'
import { formatCompactCurrency } from './format'

export type InsightSeverity = 'positive' | 'warning' | 'info'

export interface FinancialInsight {
  id: string
  severity: InsightSeverity
  title: string
  detail: string
  metric?: string
}

export interface SmartCoachReport {
  healthScore: number // 0..100
  healthLabel: string
  avgMonthlySavings: number
  insights: FinancialInsight[]
}

export function buildSmartCoachReport(
  transactions: Transaction[],
  selectedDate: Date,
  categoryMap: Record<CategoryId, CategoryMeta>,
  monthlyBudget: number,
  savingsGoals: SavingsGoal[],
): SmartCoachReport {
  const currentMonthKey = getMonthKey(selectedDate)
  const prevMonthKeys = [-1, -2, -3].map((offset) =>
    getMonthKey(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + offset, 1)),
  )

  const currentTx = transactions.filter(
    (tx) => tx.type !== 'transfer' && tx.date.startsWith(currentMonthKey),
  )
  const currentSummary = summarizeTransactions(currentTx)

  // 1. Average monthly savings across current + previous 2 months with data
  const recentKeys = [currentMonthKey, prevMonthKeys[0], prevMonthKeys[1]]
  let savingsTotal = 0
  let activeMonths = 0
  for (const key of recentKeys) {
    const list = transactions.filter(
      (tx) => tx.type !== 'transfer' && tx.date.startsWith(key),
    )
    if (list.length === 0) continue
    const s = summarizeTransactions(list)
    savingsTotal += s.balance
    activeMonths += 1
  }
  const avgMonthlySavings =
    activeMonths > 0 ? Math.round(savingsTotal / activeMonths) : 0

  // 2. Category anomaly detection (current month vs 3-month historical average)
  const currentByCat: Record<string, number> = {}
  for (const tx of currentTx) {
    if (tx.type !== 'expense') continue
    currentByCat[tx.category] = (currentByCat[tx.category] ?? 0) + tx.amount
  }

  const prevByCat: Record<string, { sum: number; months: Set<string> }> = {}
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue
    const mKey = tx.date.slice(0, 7)
    if (!prevMonthKeys.includes(mKey)) continue
    if (!prevByCat[tx.category]) {
      prevByCat[tx.category] = { sum: 0, months: new Set() }
    }
    prevByCat[tx.category].sum += tx.amount
    prevByCat[tx.category].months.add(mKey)
  }

  const insights: FinancialInsight[] = []

  let worstSpike: { catId: string; pct: number; cur: number; avg: number } | null = null
  for (const [catId, curVal] of Object.entries(currentByCat)) {
    const hist = prevByCat[catId]
    if (!hist || hist.months.size === 0) continue
    const avg = hist.sum / hist.months.size
    if (avg <= 0) continue
    const pct = Math.round(((curVal - avg) / avg) * 100)
    if (pct >= 20 && (!worstSpike || pct > worstSpike.pct)) {
      worstSpike = { catId, pct, cur: curVal, avg }
    }
  }

  if (worstSpike) {
    const meta = getCategoryMeta(categoryMap, worstSpike.catId)
    insights.push({
      id: 'cat-spike',
      severity: 'warning',
      title: `${meta.label} tăng +${worstSpike.pct}% so với trung bình`,
      detail: `Tháng này bạn đã chi ${formatCompactCurrency(worstSpike.cur)} cho ${meta.label} (trung bình 3 tháng gần nhất: ${formatCompactCurrency(worstSpike.avg)}).`,
      metric: `+${worstSpike.pct}%`,
    })
  }

  // 3. Budget pace check
  if (monthlyBudget > 0 && currentSummary.totalExpense > 0) {
    const usedPct = Math.round((currentSummary.totalExpense / monthlyBudget) * 100)
    if (usedPct >= 100) {
      insights.push({
        id: 'budget-over',
        severity: 'warning',
        title: `Đã vượt ngân sách tháng (${usedPct}%)`,
        detail: `Tổng chi tiêu hiện là ${formatCompactCurrency(currentSummary.totalExpense)} so với hạn mức ${formatCompactCurrency(monthlyBudget)}. Nên tạm hoãn các khoản mua sắm không thiết yếu.`,
        metric: `${usedPct}%`,
      })
    } else if (usedPct >= 80) {
      insights.push({
        id: 'budget-near',
        severity: 'warning',
        title: `Sắp chạm trần ngân sách (${usedPct}%)`,
        detail: `Bạn còn ${formatCompactCurrency(monthlyBudget - currentSummary.totalExpense)} trong hạn mức tháng này.`,
        metric: `${usedPct}%`,
      })
    } else {
      insights.push({
        id: 'budget-healthy',
        severity: 'positive',
        title: `Kiểm soát ngân sách tốt (${usedPct}%)`,
        detail: `Bạn đang dùng ${formatCompactCurrency(currentSummary.totalExpense)} / ${formatCompactCurrency(monthlyBudget)} ngân sách tháng.`,
        metric: `${usedPct}%`,
      })
    }
  }

  // 4. Weekend vs Weekday spending rhythm
  let weekendTotal = 0
  let weekdayTotal = 0
  const seenWeekendDates = new Set<string>()
  const seenWeekdayDates = new Set<string>()

  for (const tx of currentTx) {
    if (tx.type !== 'expense') continue
    const d = new Date(`${tx.date}T00:00:00`)
    const dow = d.getDay()
    if (dow === 0 || dow === 6) {
      weekendTotal += tx.amount
      seenWeekendDates.add(tx.date)
    } else {
      weekdayTotal += tx.amount
      seenWeekdayDates.add(tx.date)
    }
  }
  const weekendDays = seenWeekendDates.size
  const weekdayDays = seenWeekdayDates.size

  if (weekendDays > 0 && weekdayDays > 0) {
    const avgWeekend = weekendTotal / weekendDays
    const avgWeekday = weekdayTotal / weekdayDays
    if (avgWeekend > avgWeekday * 1.25) {
      const ratio = Math.round(((avgWeekend - avgWeekday) / avgWeekday) * 100)
      insights.push({
        id: 'weekend-rhythm',
        severity: 'info',
        title: `Chi tiêu cuối tuần cao hơn ngày thường +${ratio}%`,
        detail: `Trung bình ngày cuối tuần chi ${formatCompactCurrency(avgWeekend)} so với ${formatCompactCurrency(avgWeekday)} ngày thường.`,
        metric: `+${ratio}%`,
      })
    }
  }

  // 5. Savings Goal Forecast
  const activeGoal = savingsGoals.find((g) => g.savedAmount < g.targetAmount)
  if (activeGoal) {
    const remaining = activeGoal.targetAmount - activeGoal.savedAmount
    if (avgMonthlySavings > 0) {
      const monthsNeeded = Math.ceil(remaining / avgMonthlySavings)
      insights.push({
        id: 'goal-forecast',
        severity: 'positive',
        title: `Dự báo đạt "${activeGoal.title}" sau ~${monthsNeeded} tháng`,
        detail: `Còn thiếu ${formatCompactCurrency(remaining)}. Với mức tiết kiệm trung bình ${formatCompactCurrency(avgMonthlySavings)}/tháng, bạn đang đi đúng hướng.`,
        metric: `${monthsNeeded} tháng`,
      })
    } else {
      insights.push({
        id: 'goal-stalled',
        severity: 'warning',
        title: `Mục tiêu "${activeGoal.title}" đang chậm tiến độ`,
        detail: `Còn thiếu ${formatCompactCurrency(remaining)}, nhưng dòng tiền ròng trung bình gần đây chưa dương. Hãy đặt hạn mức chi tiêu để tích lũy đều hơn.`,
      })
    }
  }

  if (insights.length === 0) {
    insights.push({
      id: 'empty-start',
      severity: 'info',
      title: 'Bắt đầu ghi chép để nhận phân tích tự động',
      detail: 'Thêm vài giao dịch thu/chi trong tháng này để Trợ lý tài chính tính điểm sức khỏe và dự báo tiết kiệm cho bạn.',
    })
  }

  // 6. Health Score (0..100)
  let score = 50
  if (currentSummary.totalIncome > 0) {
    if (currentSummary.savingsRate >= 30) score += 30
    else if (currentSummary.savingsRate >= 20) score += 22
    else if (currentSummary.savingsRate >= 10) score += 12
    else if (currentSummary.balance < 0) score -= 20
  }
  if (monthlyBudget > 0 && currentSummary.totalExpense > 0) {
    const usedRatio = currentSummary.totalExpense / monthlyBudget
    if (usedRatio <= 0.8) score += 20
    else if (usedRatio <= 1) score += 8
    else score -= 15
  }
  if (worstSpike) score -= 5

  const healthScore = Math.max(15, Math.min(100, Math.round(score)))
  const healthLabel =
    healthScore >= 80
      ? 'Rất tốt'
      : healthScore >= 60
        ? 'Ổn định'
        : healthScore >= 40
          ? 'Cần chú ý'
          : 'Báo động'

  return {
    healthScore,
    healthLabel,
    avgMonthlySavings,
    insights: insights.slice(0, 4),
  }
}
