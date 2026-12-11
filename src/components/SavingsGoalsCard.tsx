import { Check, Plus, Target, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { COLOR_PRESETS } from '../data/mockData'
import type { SavingsGoal } from '../types/transaction'
import { formatCurrency, formatShortDate } from '../utils/format'
import { CurrencyInput } from './CurrencyInput'

interface SavingsGoalsCardProps {
  goals: SavingsGoal[]
  onAddGoal: (goal: Omit<SavingsGoal, 'id'>) => void
  onContributeGoal: (id: string, amount: number) => void
  onDeleteGoal: (id: string) => void
}

export function SavingsGoalsCard({
  goals,
  onAddGoal,
  onContributeGoal,
  onDeleteGoal,
}: SavingsGoalsCardProps) {
  const [isAdding, setIsAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [savedAmount, setSavedAmount] = useState('')
  const [deadline, setDeadline] = useState('')
  const [color, setColor] = useState(COLOR_PRESETS[0])

  const [contributingId, setContributingId] = useState<string | null>(null)
  const [contribution, setContribution] = useState('')

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault()
    const target = Number(targetAmount)
    const saved = Number(savedAmount) || 0
    if (!title.trim() || !target || target <= 0) return

    onAddGoal({
      title: title.trim(),
      targetAmount: target,
      savedAmount: Math.min(saved, target),
      color,
      deadline: deadline || undefined,
    })

    setTitle('')
    setTargetAmount('')
    setSavedAmount('')
    setDeadline('')
    setIsAdding(false)
  }

  const handleConfirmContribute = (e: React.FormEvent, id: string) => {
    e.preventDefault()
    const amount = Number(contribution)
    if (amount > 0) {
      onContributeGoal(id, amount)
    }
    setContribution('')
    setContributingId(null)
  }

  return (
    <section className="claret-card rounded-[26px] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
            Mục tiêu{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              tiết kiệm
            </em>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Theo dõi tiến độ các quỹ tích lũy cá nhân
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAdding((prev) => !prev)}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--soft-2)] px-3.5 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--soft-3)]"
        >
          {isAdding ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          <span>{isAdding ? 'Đóng' : 'Mục tiêu mới'}</span>
        </button>
      </div>

      {isAdding && (
        <form
          onSubmit={handleCreateGoal}
          className="mt-3 grid grid-cols-1 gap-2 rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-3 sm:grid-cols-12"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tên mục tiêu (vd: Mua xe, Quỹ du lịch...)"
            className="h-9 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none sm:col-span-3"
          />
          <div className="sm:col-span-3">
            <CurrencyInput
              required
              value={targetAmount}
              onValueChange={setTargetAmount}
              placeholder="Mục tiêu (VND)"
              className="h-9 w-full rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3.5 text-xs text-[var(--ink)] tabular-nums placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <CurrencyInput
              value={savedAmount}
              onValueChange={setSavedAmount}
              showSuffix={false}
              placeholder="Đã có (tùy chọn)"
              className="h-9 w-full rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3.5 text-xs text-[var(--ink)] tabular-nums placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            aria-label="Hạn hoàn thành"
            className="h-9 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none sm:col-span-2"
          />
          <div className="flex items-center justify-between gap-2 sm:col-span-2">
            <div className="flex items-center gap-1">
              {COLOR_PRESETS.slice(0, 4).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Màu ${c}`}
                  className={`h-4 w-4 rounded-full transition ${
                    color === c ? 'scale-125 ring-2 ring-[var(--ink)]' : 'opacity-70'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <button
              type="submit"
              className="h-9 rounded-full bg-[var(--brand)] px-3.5 text-xs font-medium text-white transition hover:brightness-110"
            >
              Tạo
            </button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="mt-4 rounded-[18px] bg-[var(--soft)] py-8 text-center text-xs text-[var(--muted)]">
          Chưa có mục tiêu tiết kiệm nào. Bấm &ldquo;Mục tiêu mới&rdquo; để bắt đầu tích lũy.
        </div>
      ) : (
        <div className="claret-scroll mt-3 grid max-h-[220px] grid-cols-1 gap-3 overflow-y-auto pr-1 md:grid-cols-3">
          {goals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100))
                : 0
            const done = goal.savedAmount >= goal.targetAmount
            const isContributing = contributingId === goal.id

            return (
              <div
                key={goal.id}
                className="flex flex-col justify-between rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-3.5 transition hover:bg-[var(--soft-2)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: `${goal.color}22`,
                        color: goal.color,
                      }}
                    >
                      <Target className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--ink)]">
                        {goal.title}
                      </p>
                      <p className="text-[11px] text-[var(--muted)]">
                        {goal.deadline ? `Hạn ${formatShortDate(goal.deadline)}` : 'Không giới hạn'}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums"
                      style={{
                        backgroundColor: done ? 'var(--green-bg)' : `${goal.color}20`,
                        color: done ? 'var(--green)' : goal.color,
                      }}
                    >
                      {pct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      aria-label={`Xóa ${goal.title}`}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--red-bg)] hover:text-[var(--red)]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--line)]">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: done ? 'var(--green)' : goal.color,
                      }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums">
                    <span className="font-semibold text-[var(--ink)]">
                      {formatCurrency(goal.savedAmount)}
                    </span>
                    <span className="text-[var(--muted)]">
                      / {formatCurrency(goal.targetAmount)}
                    </span>
                  </div>
                </div>

                {isContributing ? (
                  <form
                    onSubmit={(e) => handleConfirmContribute(e, goal.id)}
                    className="mt-2.5 flex items-center gap-1.5"
                  >
                    <div className="flex-1">
                      <CurrencyInput
                        value={contribution}
                        onValueChange={setContribution}
                        placeholder="Số tiền nạp"
                        className="h-8 w-full rounded-full border border-[var(--line-2)] bg-[var(--soft-2)] px-3 text-xs font-semibold text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
                        autoFocus
                      />
                    </div>
                    <button
                      type="submit"
                      aria-label="Xác nhận nạp"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-white"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setContributingId(null)
                        setContribution('')
                      }}
                      aria-label="Hủy"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--soft-2)] text-[var(--muted)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    disabled={done}
                    onClick={() => {
                      setContributingId(goal.id)
                      setContribution('')
                    }}
                    className="mt-2.5 inline-flex h-7 w-full items-center justify-center gap-1 rounded-full bg-[var(--soft-2)] text-[11px] font-medium text-[var(--ink-2)] transition hover:bg-[var(--soft-3)] hover:text-[var(--ink)] disabled:cursor-default disabled:opacity-60"
                  >
                    {done ? (
                      <>
                        <Check className="h-3 w-3 text-[var(--green)]" />
                        <span>Đã hoàn thành mục tiêu</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3 w-3" />
                        <span>Nạp thêm vào quỹ</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
