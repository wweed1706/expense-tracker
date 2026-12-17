import { Check, Flame, Plus, Trash2, Trophy } from 'lucide-react'
import { useState } from 'react'
import { COLOR_PRESETS } from '../../data/mockData'
import { offsetDateIso } from '../../data/lifeMockData'
import type { Habit, HabitCategory, HabitLog } from '../../types/life'
import type { HabitStreakInfo, HeatmapCell } from '../../utils/lifeInsights'

interface HabitsViewProps {
  todayIso: string
  habits: Habit[]
  habitLogs: HabitLog[]
  streaks: Record<string, HabitStreakInfo>
  heatmap: HeatmapCell[]
  weeklyRatePct: number
  onToggleHabitDate: (habitId: string, date: string) => void
  onAddHabit: (habit: Omit<Habit, 'id'>) => void
  onDeleteHabit: (habitId: string) => void
}

const CATEGORY_LABELS: Record<HabitCategory, string> = {
  health: 'Sức khỏe',
  learning: 'Học tập',
  discipline: 'Kỷ luật',
  mindset: 'Tinh thần',
}

export function HabitsView({
  todayIso,
  habits,
  habitLogs,
  streaks,
  heatmap,
  weeklyRatePct,
  onToggleHabitDate,
  onAddHabit,
  onDeleteHabit,
}: HabitsViewProps) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<HabitCategory>('discipline')
  const [targetPerWeek, setTargetPerWeek] = useState(7)
  const [color, setColor] = useState(COLOR_PRESETS[0])

  const activeHabits = habits.filter((h) => !h.archived)
  const last7Dates = Array.from({ length: 7 }, (_, i) => offsetDateIso(-(6 - i)))

  const logSet = new Set(
    habitLogs.filter((l) => l.value > 0).map((l) => `${l.habitId}::${l.date}`),
  )

  const completedToday = activeHabits.filter((h) => streaks[h.id]?.completedToday).length
  const maxBestStreak = activeHabits.reduce(
    (max, h) => Math.max(max, streaks[h.id]?.bestStreak ?? 0),
    0,
  )

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onAddHabit({
      title: title.trim(),
      category,
      color,
      targetPerWeek,
    })
    setTitle('')
  }

  const levelClass = (level: 0 | 1 | 2 | 3 | 4) => {
    switch (level) {
      case 4:
        return 'bg-[var(--brand)]'
      case 3:
        return 'bg-[var(--brand)]/75'
      case 2:
        return 'bg-[var(--brand)]/45'
      case 1:
        return 'bg-[var(--brand)]/25'
      default:
        return 'bg-[var(--soft-2)] border border-[var(--line)]'
    }
  }

  return (
    <div className="space-y-4">
      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="claret-card-brand rounded-[26px] p-5">
          <p className="text-xs font-medium text-white/80">Hoàn thành hôm nay</p>
          <p className="mt-2 text-3xl font-semibold text-white tabular-nums">
            {completedToday} / {activeHabits.length}
          </p>
          <p className="mt-1 text-xs text-white/75">
            Chạm vào từng ô ngày bên dưới để check-in
          </p>
        </div>

        <div className="claret-card rounded-[26px] p-5">
          <p className="text-xs font-medium text-[var(--muted)]">Tỷ lệ kỷ luật 7 ngày</p>
          <p className="mt-2 text-3xl font-semibold text-[var(--ink)] tabular-nums">
            {weeklyRatePct}%
          </p>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--soft-2)]">
            <div
              className="h-full rounded-full bg-[var(--green)] transition-all"
              style={{ width: `${weeklyRatePct}%` }}
            />
          </div>
        </div>

        <div className="claret-card rounded-[26px] p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[var(--muted)]">Kỷ lục chuỗi ngày</p>
            <Trophy className="h-4 w-4 text-[var(--amber)]" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-[var(--ink)] tabular-nums">
            {maxBestStreak} ngày
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Duy trì đều đặn mỗi ngày để phá kỷ lục
          </p>
        </div>
      </div>

      {/* 12-Week GitHub-Style Contribution Heatmap */}
      <section className="claret-card rounded-[26px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
              Bản đồ nhiệt{' '}
              <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                12 tuần (84 ngày)
              </em>
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Mật độ hoàn thành thói quen theo từng ngày như GitHub Contributions
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
            <span>Ít</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className={`h-3.5 w-3.5 rounded-[4px] ${levelClass(lvl)}`}
              />
            ))}
            <span>Nhiều</span>
          </div>
        </div>

        <div className="claret-scroll mt-4 overflow-x-auto pb-1">
          <div className="grid min-w-[540px] grid-flow-col grid-rows-7 gap-1.5">
            {heatmap.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.completedCount}/${cell.totalActive} thói quen`}
                className={`h-4 w-4 rounded-[5px] transition hover:scale-110 ${levelClass(cell.level)} ${
                  cell.date === todayIso ? 'ring-2 ring-[var(--ink)]' : ''
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 7-Day Matrix + Add Habit Form */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className="claret-card rounded-[26px] p-5 xl:col-span-8">
          <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
            Ma trận{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              7 ngày gần nhất
            </em>
          </h2>

          <div className="claret-scroll mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--line)] text-[11px] text-[var(--muted)]">
                  <th className="pb-2.5 font-medium">Thói quen</th>
                  {last7Dates.map((dt) => (
                    <th key={dt} className="pb-2.5 text-center font-medium tabular-nums">
                      {dt === todayIso ? 'Hôm nay' : dt.slice(8, 10) + '/' + dt.slice(5, 7)}
                    </th>
                  ))}
                  <th className="pb-2.5 text-right font-medium">Chuỗi</th>
                  <th className="pb-2.5 text-right font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {activeHabits.map((habit) => {
                  const st = streaks[habit.id]
                  return (
                    <tr key={habit.id} className="group">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: habit.color }}
                          />
                          <div>
                            <p className="font-semibold text-[var(--ink)]">{habit.title}</p>
                            <p className="text-[10px] text-[var(--muted)]">
                              {CATEGORY_LABELS[habit.category]} · Mục tiêu {habit.targetPerWeek} ngày/tuần
                            </p>
                          </div>
                        </div>
                      </td>

                      {last7Dates.map((dt) => {
                        const checked = logSet.has(`${habit.id}::${dt}`)
                        return (
                          <td key={dt} className="py-3 text-center">
                            <button
                              type="button"
                              onClick={() => onToggleHabitDate(habit.id, dt)}
                              aria-label={`${habit.title} ngày ${dt}`}
                              className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full border transition ${
                                checked
                                  ? 'border-transparent text-white shadow-xs'
                                  : 'border-[var(--line-2)] bg-[var(--soft)] hover:bg-[var(--soft-2)]'
                              }`}
                              style={
                                checked ? { backgroundColor: habit.color } : undefined
                              }
                            >
                              {checked && <Check className="h-3.5 w-3.5" />}
                            </button>
                          </td>
                        )
                      })}

                      <td className="py-3 text-right">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--amber-bg)] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[var(--amber)]">
                          <Flame className="h-3 w-3" />
                          {st?.currentStreak ?? 0}
                        </span>
                      </td>

                      <td className="py-3 pl-2 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteHabit(habit.id)}
                          aria-label={`Xóa ${habit.title}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--red-bg)] hover:text-[var(--red)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Create New Habit Form */}
        <section className="claret-card rounded-[26px] p-5 xl:col-span-4">
          <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
            Thêm{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              thói quen mới
            </em>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Xây dựng kỷ luật nhỏ mỗi ngày để tạo thay đổi bền vững
          </p>

          <form onSubmit={handleCreate} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-2)]">
                Tên thói quen
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Thiền 10 phút buổi sáng"
                className="h-10 w-full rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink-2)]">
                  Nhóm
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as HabitCategory)}
                  className="h-10 w-full rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                >
                  <option value="discipline" className="bg-[var(--card-solid)]">
                    Kỷ luật
                  </option>
                  <option value="health" className="bg-[var(--card-solid)]">
                    Sức khỏe
                  </option>
                  <option value="learning" className="bg-[var(--card-solid)]">
                    Học tập
                  </option>
                  <option value="mindset" className="bg-[var(--card-solid)]">
                    Tinh thần
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink-2)]">
                  Số ngày / tuần
                </label>
                <select
                  value={targetPerWeek}
                  onChange={(e) => setTargetPerWeek(Number(e.target.value))}
                  className="h-10 w-full rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-3 text-xs text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
                >
                  {[3, 4, 5, 6, 7].map((d) => (
                    <option key={d} value={d} className="bg-[var(--card-solid)]">
                      {d} ngày/tuần
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-[var(--ink-2)]">
                Màu nhận diện
              </span>
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    aria-label={`Chọn màu ${c}`}
                    className={`h-6 w-6 rounded-full transition ${
                      color === c
                        ? 'scale-110 ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--card-solid)]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--brand)] px-4 text-xs font-semibold text-white shadow-md shadow-[var(--brand)]/25 transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              <span>Tạo thói quen</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
