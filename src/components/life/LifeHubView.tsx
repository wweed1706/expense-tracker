import {
  AlertTriangle,
  ArrowUpRight,
  BatteryCharging,
  BookOpen,
  Check,
  CheckCircle2,
  Droplets,
  Flame,
  HeartPulse,
  Info,
  Moon,
  NotebookPen,
  Sparkles,
  Target,
  Wallet,
} from 'lucide-react'
import type {
  AppPillar,
  DailyMetric,
  Habit,
  TaskItem,
} from '../../types/life'
import { formatCompactCurrency } from '../../utils/format'
import type { HolisticLifeReport } from '../../utils/lifeInsights'

interface LifeHubViewProps {
  todayIso: string
  report: HolisticLifeReport
  habits: Habit[]
  tasks: TaskItem[]
  totalNetWorth: number
  monthlyExpense: number
  monthlyBudget: number
  onSelectPillar: (pillar: AppPillar) => void
  onToggleHabitToday: (habitId: string) => void
  onToggleTaskDone: (taskId: string) => void
  onPatchTodayMetric: (patch: Partial<Omit<DailyMetric, 'date'>>) => void
}

const MOOD_LEVELS = [
  { value: 1, emoji: '😔', label: 'Nặng nề' },
  { value: 2, emoji: '😕', label: 'Hơi xuống' },
  { value: 3, emoji: '🙂', label: 'Bình ổn' },
  { value: 4, emoji: '😊', label: 'Tích cực' },
  { value: 5, emoji: '🤩', label: 'Hứng khởi' },
]

const SLEEP_PRESETS = [6, 6.5, 7, 7.5, 8]

export function LifeHubView({
  todayIso,
  report,
  habits,
  tasks,
  totalNetWorth,
  monthlyExpense,
  monthlyBudget,
  onSelectPillar,
  onToggleHabitToday,
  onToggleTaskDone,
  onPatchTodayMetric,
}: LifeHubViewProps) {
  const activeHabits = habits.filter((h) => !h.archived)
  const { todayMetric, pillarScores, habitStreaks } = report
  const waterPct = Math.min(100, Math.round((todayMetric.waterMl / 2000) * 100))
  const budgetPct =
    monthlyBudget > 0 ? Math.min(100, Math.round((monthlyExpense / monthlyBudget) * 100)) : 0

  const pendingTasks = tasks.filter((t) => t.status === 'todo').slice(0, 4)

  const pillarCards: {
    id: AppPillar
    label: string
    score: number
    icon: typeof Wallet
  }[] = [
    { id: 'finance', label: 'Tài chính', score: pillarScores.finance, icon: Wallet },
    { id: 'habits', label: 'Kỷ luật', score: pillarScores.habits, icon: Flame },
    { id: 'health', label: 'Sức khỏe', score: pillarScores.health, icon: HeartPulse },
    { id: 'productivity', label: 'Tập trung', score: pillarScores.focus, icon: Target },
    { id: 'learning', label: 'Học tập', score: pillarScores.learning, icon: BookOpen },
    { id: 'journal', label: 'Tinh thần', score: pillarScores.wellbeing, icon: NotebookPen },
  ]

  return (
    <div className="space-y-4">
      {/* Row 1: Focal Claret Life Score Hero (8 cols) + 1-Tap Mood & Energy Check-in (4 cols) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className="claret-card-brand relative overflow-hidden rounded-[28px] p-5 sm:p-6 xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                <Sparkles className="h-3.5 w-3.5" />
                <span>LifeFlow 360° · Hôm nay ({todayIso})</span>
              </div>
              <div className="mt-3 flex items-baseline gap-3">
                <span className="text-4xl font-semibold tracking-[-1.2px] text-white tabular-nums sm:text-5xl">
                  {report.lifeScore}
                </span>
                <div>
                  <span className="text-sm font-medium text-white/80">/ 100 điểm</span>
                  <p className="text-sm font-semibold text-[#ffdbe5]">
                    Trạng thái: {report.lifeLabel}
                  </p>
                </div>
              </div>
              <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-white/80">
                Chỉ số tổng hợp trực tiếp từ 6 trụ cột cuộc sống của bạn. Chạm vào bất kỳ trụ
                cột nào bên dưới để đi sâu vào chi tiết.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {pillarCards.map(({ id, label, score, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPillar(id)}
                className="group flex flex-col justify-between rounded-[20px] border border-white/18 bg-white/10 p-3 text-left transition hover:bg-white/18"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-4 w-4 text-white/90" />
                  <ArrowUpRight className="h-3.5 w-3.5 text-white/60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                </div>
                <div className="mt-2.5">
                  <p className="text-lg font-bold text-white tabular-nums">{score}</p>
                  <p className="text-[11px] font-medium text-white/80">{label}</p>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/25">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-300"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 1-Tap Mood & Energy Card */}
        <section className="claret-card flex flex-col justify-between rounded-[28px] p-5 xl:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
                Nhịp{' '}
                <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                  tinh thần
                </em>
              </h2>
              <button
                type="button"
                onClick={() => onSelectPillar('journal')}
                className="text-xs font-semibold text-[var(--brand)] hover:underline"
              >
                Viết nhật ký →
              </button>
            </div>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Chạm nhanh để ghi nhận cảm xúc & năng lượng hôm nay
            </p>

            {/* Mood 1..5 */}
            <div className="mt-4">
              <span className="text-[11px] font-semibold text-[var(--ink-2)]">
                Tâm trạng hôm nay
              </span>
              <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                {MOOD_LEVELS.map((m) => {
                  const selected = todayMetric.mood === m.value
                  return (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => onPatchTodayMetric({ mood: m.value })}
                      className={`flex flex-col items-center rounded-[16px] border py-2 text-center transition ${
                        selected
                          ? 'border-[var(--brand)] bg-[var(--brand)] text-white shadow-sm'
                          : 'border-[var(--line)] bg-[var(--soft)] text-[var(--ink-2)] hover:bg-[var(--soft-2)]'
                      }`}
                    >
                      <span className="text-base leading-none">{m.emoji}</span>
                      <span className="mt-1 text-[10px] font-medium">{m.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Energy 1..5 */}
            <div className="mt-3.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--ink-2)]">
                  <BatteryCharging className="h-3.5 w-3.5 text-[var(--green)]" />
                  Mức năng lượng
                </span>
                <span className="font-bold tabular-nums text-[var(--brand)]">
                  {todayMetric.energy ? `${todayMetric.energy}/5` : 'Chưa chọn'}
                </span>
              </div>
              <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((lvl) => {
                  const active = (todayMetric.energy ?? 0) >= lvl
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onPatchTodayMetric({ energy: lvl })}
                      aria-label={`Năng lượng mức ${lvl}`}
                      className={`h-8 rounded-full border text-xs font-bold tabular-nums transition ${
                        active
                          ? 'border-[var(--green)] bg-[var(--green)] text-white'
                          : 'border-[var(--line)] bg-[var(--soft)] text-[var(--muted)] hover:bg-[var(--soft-2)]'
                      }`}
                    >
                      {lvl}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Row 2: 3 Quick Interactive Bento Widgets (Hydration & Sleep | Habits | Tasks & Finance) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Widget 1: Hydration & Sleep Quick Buttons */}
        <section className="claret-card flex flex-col justify-between rounded-[26px] p-5 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-medium tracking-[-0.3px] text-[var(--ink)]">
                Nước &{' '}
                <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                  giấc ngủ
                </em>
              </h2>
              <button
                type="button"
                onClick={() => onSelectPillar('health')}
                className="text-xs font-semibold text-[var(--brand)] hover:underline"
              >
                Chi tiết →
              </button>
            </div>

            {/* Water Quick Counter */}
            <div className="mt-3.5 rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-3.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                  <Droplets className="h-4 w-4 text-[var(--blue)]" />
                  Nước uống hôm nay
                </span>
                <span className="text-xs font-bold tabular-nums text-[var(--blue)]">
                  {todayMetric.waterMl} / 2.000 ml
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--soft-2)]">
                <div
                  className="h-full rounded-full bg-[var(--blue)] transition-all duration-300"
                  style={{ width: `${waterPct}%` }}
                />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onPatchTodayMetric({ waterMl: todayMetric.waterMl + 250 })
                  }
                  className="flex-1 rounded-full bg-[var(--blue)] px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-110 active:scale-95"
                >
                  +250 ml
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onPatchTodayMetric({ waterMl: todayMetric.waterMl + 500 })
                  }
                  className="flex-1 rounded-full border border-[var(--blue)]/35 bg-[var(--blue-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--blue)] transition hover:brightness-105 active:scale-95"
                >
                  +500 ml
                </button>
                {todayMetric.waterMl > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onPatchTodayMetric({
                        waterMl: Math.max(0, todayMetric.waterMl - 250),
                      })
                    }
                    className="rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                  >
                    -250
                  </button>
                )}
              </div>
            </div>

            {/* Sleep Quick Picker */}
            <div className="mt-3 rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-3.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                  <Moon className="h-4 w-4 text-[var(--brand)]" />
                  Giấc ngủ đêm qua
                </span>
                <span className="text-xs font-bold tabular-nums text-[var(--brand)]">
                  {todayMetric.sleepHours ? `${todayMetric.sleepHours} giờ` : 'Chưa ghi'}
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                {SLEEP_PRESETS.map((hrs) => {
                  const selected = todayMetric.sleepHours === hrs
                  return (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => onPatchTodayMetric({ sleepHours: hrs })}
                      className={`rounded-full py-1.5 text-xs font-semibold tabular-nums transition ${
                        selected
                          ? 'bg-[var(--brand)] text-white shadow-sm'
                          : 'border border-[var(--line)] bg-[var(--soft-2)] text-[var(--ink-2)] hover:bg-[var(--soft-3)]'
                      }`}
                    >
                      {hrs}h
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Widget 2: Today's Habits 1-Tap Checklist */}
        <section className="claret-card flex flex-col justify-between rounded-[26px] p-5 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-medium tracking-[-0.3px] text-[var(--ink)]">
                Thói quen{' '}
                <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                  hôm nay
                </em>
              </h2>
              <button
                type="button"
                onClick={() => onSelectPillar('habits')}
                className="text-xs font-semibold text-[var(--brand)] hover:underline"
              >
                Heatmap →
              </button>
            </div>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Đã hoàn thành{' '}
              <strong className="tabular-nums text-[var(--ink)]">
                {report.aiContext.habitsSummary.completedToday}/
                {report.aiContext.habitsSummary.totalActive}
              </strong>{' '}
              thói quen trong ngày
            </p>

            <ul className="mt-3.5 space-y-2">
              {activeHabits.slice(0, 5).map((habit) => {
                const streak = habitStreaks[habit.id]
                const done = Boolean(streak?.completedToday)
                return (
                  <li key={habit.id}>
                    <button
                      type="button"
                      onClick={() => onToggleHabitToday(habit.id)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-[18px] border px-3.5 py-2.5 text-left transition ${
                        done
                          ? 'border-[var(--green)]/40 bg-[var(--green-bg)]'
                          : 'border-[var(--line)] bg-[var(--soft)] hover:bg-[var(--soft-2)]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                            done
                              ? 'border-[var(--green)] bg-[var(--green)] text-white'
                              : 'border-[var(--line-2)] bg-transparent'
                          }`}
                        >
                          {done && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <span
                          className={`truncate text-xs font-semibold ${
                            done
                              ? 'text-[var(--green)] line-through opacity-85'
                              : 'text-[var(--ink)]'
                          }`}
                        >
                          {habit.title}
                        </span>
                      </div>
                      {streak && streak.currentStreak > 0 && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[var(--amber-bg)] px-2 py-0.5 text-[10px] font-bold tabular-nums text-[var(--amber)]">
                          <Flame className="h-3 w-3" />
                          {streak.currentStreak}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>

        {/* Widget 3: Priority Tasks + Finance Pulse */}
        <section className="claret-card flex flex-col justify-between rounded-[26px] p-5 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-medium tracking-[-0.3px] text-[var(--ink)]">
                Tiêu điểm &{' '}
                <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                  tài sản
                </em>
              </h2>
              <button
                type="button"
                onClick={() => onSelectPillar('productivity')}
                className="text-xs font-semibold text-[var(--brand)] hover:underline"
              >
                Pomodoro →
              </button>
            </div>

            {/* Priority Tasks */}
            <div className="mt-3 space-y-1.5">
              {pendingTasks.length === 0 ? (
                <div className="rounded-[18px] border border-[var(--line)] bg-[var(--soft)] px-3.5 py-4 text-center text-xs text-[var(--muted)]">
                  Tuyệt vời! Bạn đã xử lý hết việc cần làm.
                </div>
              ) : (
                pendingTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onToggleTaskDone(task.id)}
                    className="flex w-full items-center justify-between gap-2 rounded-[16px] border border-[var(--line)] bg-[var(--soft)] px-3 py-2 text-left transition hover:bg-[var(--soft-2)]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--line-2)]" />
                      <span className="truncate text-xs font-medium text-[var(--ink)]">
                        {task.title}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        task.priority === 'high'
                          ? 'bg-[var(--red-bg)] text-[var(--red)]'
                          : task.priority === 'medium'
                            ? 'bg-[var(--amber-bg)] text-[var(--amber)]'
                            : 'bg-[var(--soft-2)] text-[var(--muted)]'
                      }`}
                    >
                      {task.priority === 'high'
                        ? 'Cao'
                        : task.priority === 'medium'
                          ? 'Vừa'
                          : 'Thấp'}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Finance Mini Pulse */}
          <button
            type="button"
            onClick={() => onSelectPillar('finance')}
            className="mt-3.5 rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-3.5 text-left transition hover:bg-[var(--soft-2)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--muted)]">
                Tài sản ròng hiện tại
              </span>
              <span className="text-sm font-bold tabular-nums text-[var(--ink)]">
                {formatCompactCurrency(totalNetWorth)}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--muted)]">
              <span>Ngân sách chi tháng</span>
              <span className="font-semibold tabular-nums text-[var(--brand)]">
                {formatCompactCurrency(monthlyExpense)} /{' '}
                {formatCompactCurrency(monthlyBudget)} ({budgetPct}%)
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--soft-2)]">
              <div
                className={`h-full rounded-full transition-all ${
                  budgetPct >= 90 ? 'bg-[var(--red)]' : 'bg-[var(--brand)]'
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
          </button>
        </section>
      </div>

      {/* Row 3: Cross-Domain Correlation & Smart Insights Strip */}
      <section className="claret-card rounded-[26px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
              Phát hiện &{' '}
              <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                tương quan chéo
              </em>
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Phân tích tự động mối liên hệ giữa giấc ngủ, cảm xúc, thói quen và hành vi tài chính của bạn
            </p>
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {report.insights.map((ins) => {
            const isWarn = ins.severity === 'warning'
            const isPos = ins.severity === 'positive'
            return (
              <div
                key={ins.id}
                className="flex flex-col justify-between rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${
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
                    </span>
                    {ins.metric && (
                      <span className="rounded-full bg-[var(--soft-2)] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[var(--ink)]">
                        {ins.metric}
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-xs font-semibold text-[var(--ink)]">
                    {ins.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--muted)]">
                    {ins.detail}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
