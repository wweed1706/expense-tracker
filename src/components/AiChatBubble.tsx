import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { getCategoryMeta } from '../data/mockData'
import type {
  CategoryId,
  CategoryMeta,
  SavingsGoal,
  Transaction,
} from '../types/transaction'
import { getMonthKey, summarizeTransactions } from '../utils/finance'
import { buildSmartCoachReport } from '../utils/insights'

interface AiChatBubbleProps {
  transactions: Transaction[]
  selectedDate: Date
  categoryMap: Record<CategoryId, CategoryMeta>
  monthlyBudget: number
  savingsGoals: SavingsGoal[]
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  tips?: string[]
  model?: string
  isError?: boolean
}

interface AiCoachResponse {
  reply?: string
  summary?: string
  tips?: string[]
  provider?: string
  model?: string
  error?: string
}

const QUICK_PROMPTS = [
  { label: 'Phân tích sâu tháng này', question: '' },
  { label: 'Danh mục nào tốn nhất?', question: 'Danh mục nào mình đang chi tiêu nhiều nhất tháng này và nên tối ưu thế nào?' },
  { label: 'Gợi ý tiết kiệm', question: 'Với thu chi hiện tại, mình nên điều chỉnh gì để tăng tỷ lệ tiết kiệm?' },
]

export function AiChatBubble({
  transactions,
  selectedDate,
  categoryMap,
  monthlyBudget,
  savingsGoals,
}: AiChatBubbleProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [hasOpenedOnce, setHasOpenedOnce] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [aiLoading, setAiLoading] = useState(false)

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const msgSeqRef = useRef(0)

  const nextMessageId = (prefix: string) => {
    msgSeqRef.current += 1
    return `${prefix}-${msgSeqRef.current}`
  }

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

  const hasWarning = useMemo(
    () => report.insights.some((item) => item.severity === 'warning'),
    [report.insights],
  )

  const monthLabel = `Tháng ${selectedDate.getMonth() + 1}/${selectedDate.getFullYear()}`

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const el = scrollRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }, [isOpen, messages, aiLoading])

  const handleToggle = () => {
    setIsOpen((prev) => {
      const next = !prev
      if (next) setHasOpenedOnce(true)
      return next
    })
  }

  const sendToAi = async (displayText: string, question?: string) => {
    if (aiLoading) return

    const userMsg: ChatMessage = {
      id: nextMessageId('user'),
      role: 'user',
      content: displayText,
    }
    const nextHistory = [...messages, userMsg]
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }))

    setMessages((prev) => [...prev, userMsg])
    setAiLoading(true)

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
          monthLabel,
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
          question: question || undefined,
          history: nextHistory,
        }),
      })

      const data = (await res.json()) as AiCoachResponse
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: nextMessageId('err'),
            role: 'assistant',
            content: data.error || 'Không thể gọi phân tích AI lúc này.',
            isError: true,
          },
        ])
        return
      }

      const replyText =
        data.reply || data.summary || 'Mình đã phân tích dữ liệu tài chính của bạn.'
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('ai'),
          role: 'assistant',
          content: replyText,
          tips: Array.isArray(data.tips) ? data.tips : [],
          model: data.model,
        },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('err'),
          role: 'assistant',
          content:
            'Chưa kết nối được API AI. Hãy cấu hình AI_API_KEY trên Vercel để bật phân tích LLM.',
          isError: true,
        },
      ])
    } finally {
      setAiLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = inputValue.trim()
    if (!trimmed || aiLoading) return
    setInputValue('')
    void sendToAi(trimmed, trimmed)
  }

  const scoreTone =
    report.healthScore >= 80
      ? 'bg-[var(--green-bg)] text-[var(--green)]'
      : report.healthScore >= 60
        ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
        : 'bg-[var(--red-bg)] text-[var(--red)]'

  return (
    <>
      {/* Expanded Floating Chat Popup */}
      {isOpen && (
        <section
          aria-label="Trợ lý tài chính AI"
          className="claret-modal claret-modal-enter fixed right-4 bottom-20 z-40 flex max-h-[min(76vh,580px)] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[26px] sm:right-5 sm:bottom-22 sm:w-[390px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="claret-card-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate text-sm font-semibold text-[var(--ink)]">
                    Trợ lý{' '}
                    <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                      tài chính AI
                    </em>
                  </h2>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span className="text-[11px] text-[var(--muted)]">{monthLabel}</span>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${scoreTone}`}
                  >
                    {report.healthScore}/100 · {report.healthLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  title="Làm mới cuộc trò chuyện"
                  aria-label="Làm mới cuộc trò chuyện"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--soft-2)] hover:text-[var(--ink)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Thu gọn trợ lý AI"
                aria-label="Thu gọn trợ lý AI"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--soft-2)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Chat Thread */}
          <div
            ref={scrollRef}
            className="claret-scroll flex-1 space-y-3 overflow-y-auto px-4 py-3.5"
          >
            {/* Built-in Instant Statistical Insights Bubble */}
            <div className="rounded-[20px] rounded-tl-[6px] border border-[var(--line)] bg-[var(--soft)] p-3.5">
              <p className="text-xs font-semibold text-[var(--ink)]">
                Xin chào! Đây là phân tích nhanh {monthLabel.toLowerCase()} của bạn:
              </p>
              <div className="mt-2.5 space-y-2">
                {report.insights.map((item) => {
                  const isWarn = item.severity === 'warning'
                  const isPos = item.severity === 'positive'
                  return (
                    <div
                      key={item.id}
                      className="flex items-start gap-2.5 rounded-[14px] border border-[var(--line)] bg-[var(--card-solid)]/60 p-2.5"
                    >
                      <div
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          isWarn
                            ? 'bg-[var(--red-bg)] text-[var(--red)]'
                            : isPos
                              ? 'bg-[var(--green-bg)] text-[var(--green)]'
                              : 'bg-[var(--blue-bg)] text-[var(--blue)]'
                        }`}
                      >
                        {isWarn ? (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        ) : isPos ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Info className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="text-[11px] font-semibold text-[var(--ink)]">
                            {item.title}
                          </p>
                          {item.metric && (
                            <span className="shrink-0 rounded-full bg-[var(--soft-2)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[var(--ink-2)]">
                              {item.metric}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--muted)]">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Dynamic Chat Messages */}
            {messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[84%] rounded-[18px] rounded-br-[6px] bg-[var(--brand)] px-3.5 py-2.5 text-xs leading-relaxed text-white shadow-sm">
                    {msg.content}
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex justify-start">
                  <div
                    className={`max-w-[90%] rounded-[18px] rounded-bl-[6px] px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.isError
                        ? 'bg-[var(--red-bg)] font-medium text-[var(--red)]'
                        : 'border border-[var(--brand)]/20 bg-[var(--brand-soft)]/45 text-[var(--ink)]'
                    }`}
                  >
                    <p>{msg.content}</p>
                    {msg.tips && msg.tips.length > 0 && (
                      <ul className="mt-2 list-inside list-disc space-y-1 text-[11px] text-[var(--ink-2)]">
                        {msg.tips.map((tip, idx) => (
                          <li key={idx}>{tip}</li>
                        ))}
                      </ul>
                    )}
                    {msg.model && (
                      <p className="mt-1.5 text-[10px] text-[var(--muted)]">
                        {msg.model}
                      </p>
                    )}
                  </div>
                </div>
              ),
            )}

            {aiLoading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-[18px] rounded-bl-[6px] border border-[var(--line)] bg-[var(--soft)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--brand)]" />
                  <span>AI đang phân tích...</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-[var(--line)] px-3.5 pt-2.5 pb-1.5">
            {QUICK_PROMPTS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={aiLoading}
                onClick={() => void sendToAi(chip.label, chip.question)}
                className="shrink-0 rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-2)] transition hover:border-[var(--brand)]/40 hover:bg-[var(--brand-soft)]/50 hover:text-[var(--brand)] disabled:opacity-50"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 px-3.5 pt-1.5 pb-3.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Hỏi trợ lý tài chính..."
              disabled={aiLoading}
              className="h-10 min-w-0 flex-1 rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-4 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={aiLoading || !inputValue.trim()}
              aria-label="Gửi câu hỏi"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-white shadow-sm shadow-[var(--brand)]/25 transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {aiLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </section>
      )}

      {/* Persistent Floating Chat Bubble Trigger */}
      <button
        type="button"
        onClick={handleToggle}
        aria-label={isOpen ? 'Đóng trợ lý tài chính AI' : 'Mở trợ lý tài chính AI'}
        aria-expanded={isOpen}
        title="Trợ lý tài chính AI"
        className="claret-card-brand fixed right-4 bottom-4 z-40 flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-transform duration-200 hover:scale-105 active:scale-95 sm:right-5 sm:bottom-5"
      >
        {isOpen ? (
          <X className="h-6 w-6 text-white" />
        ) : (
          <Sparkles className="h-6 w-6 text-white" />
        )}

        {!isOpen && hasWarning && !hasOpenedOnce && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0.5 flex h-3.5 w-3.5"
          >
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-75" />
            <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-[var(--brand-deep)] bg-amber-400" />
          </span>
        )}
      </button>
    </>
  )
}
