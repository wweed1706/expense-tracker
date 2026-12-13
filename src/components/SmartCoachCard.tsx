import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { getCategoryMeta } from '../data/mockData'
import type {
  CategoryId,
  CategoryMeta,
  SavingsGoal,
  Transaction,
} from '../types/transaction'
import { getMonthKey, summarizeTransactions } from '../utils/finance'
import { buildSmartCoachReport } from '../utils/insights'

interface SmartCoachCardProps {
  transactions: Transaction[]
  selectedDate: Date
  categoryMap: Record<CategoryId, CategoryMeta>
  monthlyBudget: number
  savingsGoals: SavingsGoal[]
}

interface AiCoachAdvice {
  summary: string
  tips: string[]
  provider?: string
  model?: string
}

export function SmartCoachCard({
  transactions,
  selectedDate,
  categoryMap,
  monthlyBudget,
  savingsGoals,
}: SmartCoachCardProps) {
  const [aiLoading, setAiLoading] = useState(false)
  const [aiAdvice, setAiAdvice] = useState<AiCoachAdvice | null>(null)
  const [aiError, setAiError] = useState<string | null>(null)

  const report = useMemo(
    () =>
      buildSmartCoachReport(
        transactions,
        selectedDate,
        categoryMap,
        monthlyBudget,
        savingsGoals,
      ),
    [transactions, selectedDate, categoryMap, monthlyBudget, savingsGoals],
  )

  const handleRequestDeepAi = async () => {
    setAiLoading(true)
    setAiError(null)
    try {
      const mKey = getMonthKey(selectedDate)
      const monthTx = transactions.filter(
        (tx) => tx.type !== 'transfer' && tx.date.startsWith(mKey),
      )
      const sum = summarizeTransactions(monthTx)
      const catTotals: Record<string, number> = {}
      for (const tx of monthTx) {
        if (tx.type !== 'expense') continue
        catTotals[tx.category] = (catTotals[tx.category] ?? 0) + tx.amount
      }
      const topCategories = Object.entries(catTotals)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([catId, amount]) => ({
          label: getCategoryMeta(categoryMap, catId).label,
          amount,
        }))

      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthLabel: `Tháng ${selectedDate.getMonth() + 1}/${selectedDate.getFullYear()}`,
          totalIncome: sum.totalIncome,
          totalExpense: sum.totalExpense,
          monthlyBudget,
          savingsRate: sum.savingsRate,
          topCategories,
          goals: savingsGoals.map((g) => ({
            title: g.title,
            savedAmount: g.savedAmount,
            targetAmount: g.targetAmount,
          })),
        }),
      })

      const data = (await res.json()) as AiCoachAdvice & { error?: string }
      if (!res.ok) {
        setAiError(data.error || 'Không thể gọi phân tích AI lúc này.')
        return
      }
      setAiAdvice(data)
    } catch {
      setAiError(
        'Chưa kết nối được API AI. Hãy cấu hình AI_API_KEY trên Vercel để bật phân tích LLM.',
      )
    } finally {
      setAiLoading(false)
    }
  }

  const scoreTone =
    report.healthScore >= 80
      ? 'bg-[var(--green-bg)] text-[var(--green)]'
      : report.healthScore >= 60
        ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
        : 'bg-[var(--red-bg)] text-[var(--red)]'

  return (
    <section className="claret-card rounded-[26px] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
            <Sparkles className="h-[18px] w-[18px]" />
          </div>
          <div>
            <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
              Trợ lý{' '}
              <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                tài chính
              </em>
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Phân tích tự động nhịp chi tiêu, cảnh báo bất thường & dự báo tiết kiệm
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${scoreTone}`}
          >
            <span>Điểm tài chính: {report.healthScore}/100</span>
            <span className="opacity-80">· {report.healthLabel}</span>
          </span>

          <button
            type="button"
            disabled={aiLoading}
            onClick={() => void handleRequestDeepAi()}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--brand)] px-3.5 text-xs font-semibold text-white shadow-sm shadow-[var(--brand)]/25 transition hover:brightness-110 disabled:opacity-60"
          >
            {aiLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>{aiLoading ? 'Đang phân tích...' : 'Tư vấn sâu bằng AI'}</span>
          </button>
        </div>
      </div>

      {/* Instant Statistical Insights Grid */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {report.insights.map((item) => {
          const isWarn = item.severity === 'warning'
          const isPos = item.severity === 'positive'
          return (
            <div
              key={item.id}
              className="flex items-start gap-3 rounded-[18px] border border-[var(--line)] bg-[var(--soft)] p-3.5"
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  isWarn
                    ? 'bg-[var(--red-bg)] text-[var(--red)]'
                    : isPos
                      ? 'bg-[var(--green-bg)] text-[var(--green)]'
                      : 'bg-[var(--blue-bg)] text-[var(--blue)]'
                }`}
              >
                {isWarn ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : isPos ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Info className="h-4 w-4" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    {item.title}
                  </p>
                  {item.metric && (
                    <span className="shrink-0 rounded-full bg-[var(--soft-2)] px-2 py-0.5 text-[10px] font-bold tabular-nums text-[var(--ink-2)]">
                      {item.metric}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--muted)]">
                  {item.detail}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Optional Deep LLM Advice Area */}
      {aiError && (
        <p className="mt-3 rounded-[14px] bg-[var(--red-bg)] px-3.5 py-2 text-xs font-medium text-[var(--red)]">
          {aiError}
        </p>
      )}

      {aiAdvice && (
        <div className="mt-3.5 rounded-[18px] border border-[var(--brand)]/25 bg-[var(--brand-soft)]/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--brand)]">
              Nhận xét từ AI Financial Coach
            </p>
            {aiAdvice.model && (
              <span className="rounded-full bg-[var(--soft)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--muted)]">
                {aiAdvice.model}
              </span>
            )}
          </div>
          {aiAdvice.summary && (
            <p className="mt-1.5 text-xs font-medium text-[var(--ink)]">
              {aiAdvice.summary}
            </p>
          )}
          {aiAdvice.tips.length > 0 && (
            <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-[var(--ink-2)]">
              {aiAdvice.tips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
