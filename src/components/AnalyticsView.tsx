import { useMemo, useState } from 'react'
import type {
  AnalyticsPeriod,
  CategoryId,
  CategoryMeta,
  SavingsGoal,
  Transaction,
} from '../types/transaction'
import { DailySpendingChart, type TrendPoint } from './DailySpendingChart'
import { SavingsGoalsCard } from './SavingsGoalsCard'
import { SmartCoachCard } from './SmartCoachCard'
import { SpendingDonutCard } from './SpendingDonutCard'
import { SummaryCards, type PeriodComparison } from './SummaryCards'

interface AnalyticsViewProps {
  transactions: Transaction[]
  selectedDate: Date
  categoryMap: Record<CategoryId, CategoryMeta>
  monthlyBudget: number
  savingsGoals: SavingsGoal[]
  onAddGoal: (goal: Omit<SavingsGoal, 'id'>) => void
  onContributeGoal: (id: string, amount: number) => void
  onDeleteGoal: (id: string) => void
}

const PERIOD_TABS: { value: AnalyticsPeriod; label: string }[] = [
  { value: 'month', label: 'Tháng' },
  { value: 'quarter', label: 'Quý' },
  { value: 'year', label: 'Năm' },
]

function summarize(list: Transaction[]) {
  let totalIncome = 0
  let totalExpense = 0
  let incomeCount = 0
  let expenseCount = 0

  for (const tx of list) {
    if (tx.type === 'transfer') continue
    if (tx.type === 'income') {
      totalIncome += tx.amount
      incomeCount += 1
    } else {
      totalExpense += tx.amount
      expenseCount += 1
    }
  }

  const balance = totalIncome - totalExpense
  const savingsRate =
    totalIncome > 0
      ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100))
      : 0

  return { balance, totalIncome, totalExpense, incomeCount, expenseCount, savingsRate }
}

function calcPctDelta(current: number, previous: number): number | null {
  if (previous === 0) return null
  return Math.round(((current - previous) / Math.abs(previous)) * 100)
}

function getMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`
}

export function AnalyticsView({
  transactions,
  selectedDate,
  categoryMap,
  monthlyBudget,
  savingsGoals,
  onAddGoal,
  onContributeGoal,
  onDeleteGoal,
}: AnalyticsViewProps) {
  const [period, setPeriod] = useState<AnalyticsPeriod>('month')

  const year = selectedDate.getFullYear()
  const monthIndex = selectedDate.getMonth()
  const quarterIndex = Math.floor(monthIndex / 3)

  const {
    periodLabel,
    periodTransactions,
    comparison,
    trendPoints,
    trendTitle,
    trendAccent,
    trendSubtitle,
  } = useMemo(() => {
    if (period === 'month') {
      const curKey = getMonthKey(year, monthIndex)
      const prevDate = new Date(year, monthIndex - 1, 1)
      const prevKey = getMonthKey(prevDate.getFullYear(), prevDate.getMonth())

      const curTx = transactions.filter((tx) => tx.date.startsWith(curKey))
      const prevTx = transactions.filter((tx) => tx.date.startsWith(prevKey))

      const curSum = summarize(curTx)
      const prevSum = summarize(prevTx)

      const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
      const dailyTotals = new Array<number>(daysInMonth).fill(0)
      for (const tx of curTx) {
        if (tx.type !== 'expense') continue
        const day = Number(tx.date.slice(8, 10))
        if (day >= 1 && day <= daysInMonth) {
          dailyTotals[day - 1] += tx.amount
        }
      }

      const points: TrendPoint[] = dailyTotals.map((amount, idx) => {
        const d = idx + 1
        return {
          key: `d-${d}`,
          label: String(d),
          fullLabel: `${String(d).padStart(2, '0')}/${String(monthIndex + 1).padStart(2, '0')}`,
          amount,
        }
      })

      const comp: PeriodComparison = {
        balanceDeltaPct: calcPctDelta(curSum.balance, prevSum.balance),
        incomeDeltaPct: calcPctDelta(curSum.totalIncome, prevSum.totalIncome),
        expenseDeltaPct: calcPctDelta(curSum.totalExpense, prevSum.totalExpense),
        savingsRateDeltaPts:
          prevSum.totalIncome > 0 ? curSum.savingsRate - prevSum.savingsRate : null,
        label: 'vs tháng trước',
      }

      return {
        periodLabel: `Tháng ${monthIndex + 1}, ${year}`,
        periodTransactions: curTx,
        comparison: comp,
        trendPoints: points,
        trendTitle: 'Chi tiêu theo',
        trendAccent: 'ngày',
        trendSubtitle: `Biến động chi tiêu từng ngày trong Tháng ${monthIndex + 1}/${year}`,
      }
    }

    if (period === 'quarter') {
      const startMonth = quarterIndex * 3
      const curKeys = [0, 1, 2].map((i) => getMonthKey(year, startMonth + i))
      const prevStartDate = new Date(year, startMonth - 3, 1)
      const prevKeys = [0, 1, 2].map((i) => {
        const d = new Date(
          prevStartDate.getFullYear(),
          prevStartDate.getMonth() + i,
          1,
        )
        return getMonthKey(d.getFullYear(), d.getMonth())
      })

      const curTx = transactions.filter((tx) =>
        curKeys.some((k) => tx.date.startsWith(k)),
      )
      const prevTx = transactions.filter((tx) =>
        prevKeys.some((k) => tx.date.startsWith(k)),
      )
      const curSum = summarize(curTx)
      const prevSum = summarize(prevTx)

      const points: TrendPoint[] = curKeys.map((k, idx) => {
        const m = startMonth + idx + 1
        const amount = curTx
          .filter((tx) => tx.type === 'expense' && tx.date.startsWith(k))
          .reduce((s, tx) => s + tx.amount, 0)
        return {
          key: k,
          label: `Tháng ${m}`,
          fullLabel: `Tháng ${m}/${year}`,
          amount,
        }
      })

      const comp: PeriodComparison = {
        balanceDeltaPct: calcPctDelta(curSum.balance, prevSum.balance),
        incomeDeltaPct: calcPctDelta(curSum.totalIncome, prevSum.totalIncome),
        expenseDeltaPct: calcPctDelta(curSum.totalExpense, prevSum.totalExpense),
        savingsRateDeltaPts:
          prevSum.totalIncome > 0 ? curSum.savingsRate - prevSum.savingsRate : null,
        label: 'vs quý trước',
      }

      return {
        periodLabel: `Quý ${quarterIndex + 1}, ${year}`,
        periodTransactions: curTx,
        comparison: comp,
        trendPoints: points,
        trendTitle: 'Chi tiêu trong',
        trendAccent: `Quý ${quarterIndex + 1}`,
        trendSubtitle: `Tổng chi tiêu từng tháng trong Quý ${quarterIndex + 1}/${year}`,
      }
    }

    // Year view
    const yearPrefix = `${year}-`
    const prevYearPrefix = `${year - 1}-`
    const curTx = transactions.filter((tx) => tx.date.startsWith(yearPrefix))
    const prevTx = transactions.filter((tx) => tx.date.startsWith(prevYearPrefix))
    const curSum = summarize(curTx)
    const prevSum = summarize(prevTx)

    const points: TrendPoint[] = Array.from({ length: 12 }, (_, mIdx) => {
      const k = getMonthKey(year, mIdx)
      const amount = curTx
        .filter((tx) => tx.type === 'expense' && tx.date.startsWith(k))
        .reduce((s, tx) => s + tx.amount, 0)
      return {
        key: k,
        label: `T${mIdx + 1}`,
        fullLabel: `Tháng ${mIdx + 1}/${year}`,
        amount,
      }
    })

    const comp: PeriodComparison = {
      balanceDeltaPct: calcPctDelta(curSum.balance, prevSum.balance),
      incomeDeltaPct: calcPctDelta(curSum.totalIncome, prevSum.totalIncome),
      expenseDeltaPct: calcPctDelta(curSum.totalExpense, prevSum.totalExpense),
      savingsRateDeltaPts:
        prevSum.totalIncome > 0 ? curSum.savingsRate - prevSum.savingsRate : null,
      label: 'vs năm trước',
    }

    return {
      periodLabel: `Năm ${year}`,
      periodTransactions: curTx,
      comparison: comp,
      trendPoints: points,
      trendTitle: 'Chi tiêu theo',
      trendAccent: `năm ${year}`,
      trendSubtitle: `Tổng hợp chi tiêu 12 tháng trong năm ${year}`,
    }
  }, [period, transactions, year, monthIndex, quarterIndex])

  const summary = useMemo(
    () => summarize(periodTransactions),
    [periodTransactions],
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--soft)] p-1">
          {PERIOD_TABS.map((tab) => {
            const active = period === tab.value
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setPeriod(tab.value)}
                className={`rounded-full px-4 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-[var(--solid)] text-[var(--on-solid)] shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <span className="rounded-full bg-[var(--soft)] px-3 py-1 text-xs font-medium text-[var(--muted)]">
          Kỳ phân tích:{' '}
          <strong className="text-[var(--ink)]">{periodLabel}</strong>
        </span>
      </div>

      <SummaryCards
        balance={summary.balance}
        totalIncome={summary.totalIncome}
        totalExpense={summary.totalExpense}
        incomeCount={summary.incomeCount}
        expenseCount={summary.expenseCount}
        comparison={comparison}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <DailySpendingChart
            points={trendPoints}
            title={trendTitle}
            accentWord={trendAccent}
            subtitle={trendSubtitle}
          />
        </div>
        <div className="xl:col-span-5">
          <SpendingDonutCard
            transactions={periodTransactions}
            categoryMap={categoryMap}
            totalExpense={summary.totalExpense}
          />
        </div>
      </div>

      <SmartCoachCard
        transactions={transactions}
        selectedDate={selectedDate}
        categoryMap={categoryMap}
        monthlyBudget={monthlyBudget}
        savingsGoals={savingsGoals}
      />

      <SavingsGoalsCard
        goals={savingsGoals}
        onAddGoal={onAddGoal}
        onContributeGoal={onContributeGoal}
        onDeleteGoal={onDeleteGoal}
      />
    </div>
  )
}
