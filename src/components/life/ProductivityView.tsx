import {
  Check,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Target,
  Trash2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { COLOR_PRESETS } from '../../data/mockData'
import type {
  FocusSession,
  LifeGoal,
  LifeGoalPillar,
  TaskItem,
  TaskPriority,
} from '../../types/life'

interface ProductivityViewProps {
  todayIso: string
  tasks: TaskItem[]
  focusSessions: FocusSession[]
  lifeGoals: LifeGoal[]
  weeklyFocusMin: number
  onAddTask: (task: Omit<TaskItem, 'id'>) => void
  onToggleTaskDone: (taskId: string) => void
  onDeleteTask: (taskId: string) => void
  onRecordFocusSession: (session: Omit<FocusSession, 'id'>) => void
  onSaveLifeGoal: (goal: LifeGoal, isEdit: boolean) => void
  onDeleteLifeGoal: (goalId: string) => void
}

const TIMER_PRESETS = [
  { label: 'Pomodoro 25p', minutes: 25 },
  { label: 'Deep Work 50p', minutes: 50 },
  { label: 'Sprint 15p', minutes: 15 },
]

const PILLAR_LABELS: Record<LifeGoalPillar, string> = {
  career: 'Sự nghiệp',
  learning: 'Học tập',
  health: 'Sức khỏe',
  finance: 'Tài chính',
  personal: 'Cá nhân',
}

export function ProductivityView({
  todayIso,
  tasks,
  focusSessions,
  lifeGoals,
  weeklyFocusMin,
  onAddTask,
  onToggleTaskDone,
  onDeleteTask,
  onRecordFocusSession,
  onSaveLifeGoal,
  onDeleteLifeGoal,
}: ProductivityViewProps) {
  // Pomodoro / Deep Work Timer State
  const [presetMinutes, setPresetMinutes] = useState(25)
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState<string>('')

  // Task Form State
  const [taskFilter, setTaskFilter] = useState<'todo' | 'done' | 'all'>('todo')
  const [taskTitle, setTaskTitle] = useState('')
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium')

  // Life Goal Form State
  const [goalTitle, setGoalTitle] = useState('')
  const [goalPillar, setGoalPillar] = useState<LifeGoalPillar>('career')
  const [goalTarget, setGoalTarget] = useState('100')
  const [goalUnit, setGoalUnit] = useState('giờ')

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id)
          setRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [running])

  const selectPreset = (mins: number) => {
    setRunning(false)
    setPresetMinutes(mins)
    setSecondsLeft(mins * 60)
  }

  const handleCompleteFocusNow = () => {
    const elapsedMin = Math.max(
      1,
      Math.round((presetMinutes * 60 - secondsLeft) / 60) || presetMinutes,
    )
    const linkedTask = tasks.find((t) => t.id === selectedTaskId)
    onRecordFocusSession({
      taskId: linkedTask?.id,
      title: linkedTask ? linkedTask.title : `Phiên tập trung ${presetMinutes} phút`,
      durationMinutes: secondsLeft === 0 ? presetMinutes : elapsedMin,
      date: todayIso,
    })
    setRunning(false)
    setSecondsLeft(presetMinutes * 60)
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const ss = String(secondsLeft % 60).padStart(2, '0')

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault()
    if (!taskTitle.trim()) return
    onAddTask({
      title: taskTitle.trim(),
      priority: taskPriority,
      status: 'todo',
      dueDate: todayIso,
      focusMinutes: 0,
    })
    setTaskTitle('')
  }

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault()
    const targetNum = Math.max(1, Number(goalTarget) || 100)
    if (!goalTitle.trim()) return
    onSaveLifeGoal(
      {
        id: `lg-${Date.now()}`,
        title: goalTitle.trim(),
        pillar: goalPillar,
        currentValue: 0,
        targetValue: targetNum,
        unit: goalUnit.trim() || '%',
        color: COLOR_PRESETS[Math.floor(Math.random() * COLOR_PRESETS.length)],
        status: 'active',
      },
      false,
    )
    setGoalTitle('')
  }

  const visibleTasks = tasks.filter((t) =>
    taskFilter === 'all' ? true : t.status === taskFilter,
  )

  const todayFocusMin = focusSessions
    .filter((s) => s.date === todayIso)
    .reduce((acc, s) => acc + s.durationMinutes, 0)

  return (
    <div className="space-y-4">
      {/* Row 1: Pomodoro / Deep Work Studio (5 cols) + Daily Tasks Manager (7 cols) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className="claret-card-dark flex flex-col justify-between rounded-[28px] p-5 sm:p-6 xl:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-semibold text-[#ffdbe5]">
                <Clock className="h-3.5 w-3.5" />
                Deep Work & Pomodoro
              </span>
              <span className="text-xs text-white/70 tabular-nums">
                Hôm nay: <strong className="text-white">{todayFocusMin}p</strong> · Tuần:{' '}
                <strong className="text-white">{weeklyFocusMin}p</strong>
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {TIMER_PRESETS.map((p) => (
                <button
                  key={p.minutes}
                  type="button"
                  onClick={() => selectPreset(p.minutes)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    presetMinutes === p.minutes
                      ? 'bg-[var(--brand)] text-white'
                      : 'bg-white/10 text-white/80 hover:bg-white/18'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="my-6 text-center">
              <p className="text-5xl font-semibold tracking-[-1.5px] text-white tabular-nums sm:text-6xl">
                {mm}:{ss}
              </p>
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                aria-label="Chọn đầu việc tập trung"
                className="mt-3 h-9 max-w-full rounded-full border border-white/18 bg-white/10 px-3.5 text-xs text-white focus:outline-none"
              >
                <option value="" className="bg-[#231017] text-white">
                  -- Phiên tập trung tự do --
                </option>
                {tasks
                  .filter((t) => t.status === 'todo')
                  .map((t) => (
                    <option key={t.id} value={t.id} className="bg-[#231017] text-white">
                      {t.title}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--brand)] px-4 text-xs font-semibold text-white shadow-md transition hover:brightness-110"
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>Tạm dừng</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Bắt đầu tập trung</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCompleteFocusNow}
              title="Ghi nhận phiên tập trung ngay"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-white/14 px-3.5 text-xs font-semibold text-white transition hover:bg-white/22"
            >
              <CheckCircle2 className="h-4 w-4 text-[#34d399]" />
              <span>Ghi phiên</span>
            </button>

            <button
              type="button"
              onClick={() => selectPreset(presetMinutes)}
              aria-label="Đặt lại đồng hồ"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/18"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Daily Tasks Card */}
        <section className="claret-card rounded-[28px] p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
                Danh sách{' '}
                <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                  đầu việc
                </em>
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Tập trung giải quyết các đầu việc ưu tiên cao trong ngày
              </p>
            </div>

            <div className="flex rounded-full border border-[var(--line)] bg-[var(--soft)] p-1 text-xs">
              {(
                [
                  { id: 'todo', label: 'Đang mở' },
                  { id: 'done', label: 'Hoàn thành' },
                  { id: 'all', label: 'Tất cả' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTaskFilter(tab.id)}
                  className={`rounded-full px-3 py-1 font-semibold transition ${
                    taskFilter === tab.id
                      ? 'bg-[var(--brand)] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateTask} className="mt-3.5 flex flex-wrap gap-2">
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Nhập việc cần làm hôm nay..."
              className="h-10 min-w-[180px] flex-1 rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-4 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
            />
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
              aria-label="Độ ưu tiên"
              className="h-10 rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
            >
              <option value="high" className="bg-[var(--card-solid)]">
                Ưu tiên Cao
              </option>
              <option value="medium" className="bg-[var(--card-solid)]">
                Ưu tiên Vừa
              </option>
              <option value="low" className="bg-[var(--card-solid)]">
                Ưu tiên Thấp
              </option>
            </select>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--brand)] px-4 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm</span>
            </button>
          </form>

          <ul className="claret-scroll mt-4 max-h-[260px] space-y-2 overflow-y-auto pr-1">
            {visibleTasks.length === 0 ? (
              <li className="rounded-[18px] bg-[var(--soft)] py-8 text-center text-xs text-[var(--muted)]">
                Chưa có đầu việc nào trong mục này.
              </li>
            ) : (
              visibleTasks.map((task) => {
                const done = task.status === 'done'
                return (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-2.5 rounded-[18px] border border-[var(--line)] bg-[var(--soft)] px-3.5 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTaskDone(task.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                          done
                            ? 'border-[var(--green)] bg-[var(--green)] text-white'
                            : 'border-[var(--line-2)]'
                        }`}
                      >
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-xs font-semibold ${
                            done
                              ? 'text-[var(--muted)] line-through'
                              : 'text-[var(--ink)]'
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.focusMinutes > 0 && (
                          <p className="text-[10px] text-[var(--muted)] tabular-nums">
                            Đã tập trung {task.focusMinutes} phút
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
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
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Xóa ${task.title}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--red-bg)] hover:text-[var(--red)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                )
              })
            )}
          </ul>
        </section>
      </div>

      {/* Row 2: Life Goals / OKRs */}
      <section className="claret-card rounded-[28px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="inline-flex items-center gap-2 text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
              <Target className="h-4 w-4 text-[var(--brand)]" />
              <span>
                Mục tiêu lớn{' '}
                <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                  cuộc sống (Life Goals)
                </em>
              </span>
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Theo dõi các cột mốc dài hạn và bấm nút + để cộng nhanh tiến độ thực tế
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {lifeGoals.map((goal) => {
            const pct = Math.min(
              100,
              Math.round((goal.currentValue / Math.max(1, goal.targetValue)) * 100),
            )
            return (
              <div
                key={goal.id}
                className="flex flex-col justify-between rounded-[22px] border border-[var(--line)] bg-[var(--soft)] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[var(--soft-2)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ink-2)]">
                      {PILLAR_LABELS[goal.pillar]}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteLifeGoal(goal.id)}
                      aria-label={`Xóa ${goal.title}`}
                      className="text-[var(--muted)] hover:text-[var(--red)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[var(--ink)]">
                    {goal.title}
                  </p>
                  <p className="mt-1 text-xs font-bold tabular-nums text-[var(--brand)]">
                    {goal.currentValue} / {goal.targetValue} {goal.unit} ({pct}%)
                  </p>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--soft-2)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: goal.color }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex gap-1.5">
                  {[1, 5].map((step) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() => {
                        const nextVal = Math.min(
                          goal.targetValue,
                          goal.currentValue + step,
                        )
                        onSaveLifeGoal(
                          {
                            ...goal,
                            currentValue: nextVal,
                            status: nextVal >= goal.targetValue ? 'completed' : 'active',
                          },
                          true,
                        )
                      }}
                      className="flex-1 rounded-full border border-[var(--line-2)] bg-[var(--soft-2)] py-1 text-xs font-semibold tabular-nums text-[var(--ink)] transition hover:bg-[var(--soft-3)]"
                    >
                      +{step} {goal.unit}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Add Life Goal Quick Bar */}
        <form
          onSubmit={handleCreateGoal}
          className="mt-4 grid grid-cols-1 gap-2 rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-3 sm:grid-cols-12"
        >
          <input
            type="text"
            required
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            placeholder="Tên mục tiêu lớn (vd: Chạy bộ 150km, Học 50 giờ AI...)"
            className="h-9 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none sm:col-span-5"
          />
          <select
            value={goalPillar}
            onChange={(e) => setGoalPillar(e.target.value as LifeGoalPillar)}
            className="h-9 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3 text-xs text-[var(--ink)] sm:col-span-2"
          >
            <option value="career" className="bg-[var(--card-solid)]">
              Sự nghiệp
            </option>
            <option value="learning" className="bg-[var(--card-solid)]">
              Học tập
            </option>
            <option value="health" className="bg-[var(--card-solid)]">
              Sức khỏe
            </option>
            <option value="personal" className="bg-[var(--card-solid)]">
              Cá nhân
            </option>
          </select>
          <input
            type="number"
            min="1"
            value={goalTarget}
            onChange={(e) => setGoalTarget(e.target.value)}
            placeholder="Mục tiêu"
            className="h-9 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3 text-xs text-[var(--ink)] tabular-nums sm:col-span-2"
          />
          <input
            type="text"
            value={goalUnit}
            onChange={(e) => setGoalUnit(e.target.value)}
            placeholder="Đơn vị (giờ, cuốn...)"
            className="h-9 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3 text-xs text-[var(--ink)] sm:col-span-1"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-full bg-[var(--brand)] px-3 text-xs font-semibold text-white sm:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Thêm mục tiêu</span>
          </button>
        </form>
      </section>
    </div>
  )
}
