import { Activity, Droplets, Dumbbell, Moon, Scale, Star } from 'lucide-react'
import { useState } from 'react'
import { offsetDateIso } from '../../data/lifeMockData'
import type { DailyMetric } from '../../types/life'

interface HealthViewProps {
  todayIso: string
  todayMetric: DailyMetric
  dailyMetrics: DailyMetric[]
  avgSleep7d: number
  weeklyWorkoutMin: number
  latestWeightKg: number | null
  onPatchDailyMetric: (
    date: string,
    patch: Partial<Omit<DailyMetric, 'date'>>,
  ) => void
}

const SLEEP_OPTIONS = [5.5, 6, 6.5, 7, 7.5, 8, 8.5]
const WORKOUT_TYPES = ['Chạy bộ', 'Tập Gym', 'Yoga / Giãn cơ', 'Đi bộ nhanh', 'Đạp xe']

export function HealthView({
  todayIso,
  todayMetric,
  dailyMetrics,
  avgSleep7d,
  weeklyWorkoutMin,
  latestWeightKg,
  onPatchDailyMetric,
}: HealthViewProps) {
  const [weightInput, setWeightInput] = useState(
    todayMetric.weightKg ? String(todayMetric.weightKg) : '',
  )
  const [selectedWorkoutTag, setSelectedWorkoutTag] = useState(
    todayMetric.workoutNote || WORKOUT_TYPES[0],
  )

  const metricMap: Record<string, DailyMetric> = {}
  for (const m of dailyMetrics) {
    metricMap[m.date] = m
  }

  const last14Days = Array.from({ length: 14 }, (_, i) => offsetDateIso(-(13 - i)))
  const waterPct = Math.min(100, Math.round((todayMetric.waterMl / 2000) * 100))
  const workoutGoalPct = Math.min(100, Math.round((weeklyWorkoutMin / 150) * 100))

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault()
    const num = Number(weightInput)
    if (!Number.isFinite(num) || num <= 20 || num > 300) return
    onPatchDailyMetric(todayIso, { weightKg: Number(num.toFixed(1)) })
  }

  return (
    <div className="space-y-4">
      {/* Top Health KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="claret-card-brand rounded-[26px] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/80">Nước uống hôm nay</span>
            <Droplets className="h-4 w-4 text-white/90" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-white tabular-nums">
            {todayMetric.waterMl} ml
          </p>
          <p className="mt-1 text-xs text-white/75">Đạt {waterPct}% mục tiêu 2.000 ml</p>
        </div>

        <div className="claret-card rounded-[26px] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--muted)]">Giấc ngủ TB 7 ngày</span>
            <Moon className="h-4 w-4 text-[var(--brand)]" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-[var(--ink)] tabular-nums">
            {avgSleep7d > 0 ? `${avgSleep7d}h` : '--'}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">Khuyến nghị 7.0 – 8.0 giờ/đêm</p>
        </div>

        <div className="claret-card rounded-[26px] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--muted)]">Vận động 7 ngày</span>
            <Activity className="h-4 w-4 text-[var(--green)]" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-[var(--ink)] tabular-nums">
            {weeklyWorkoutMin} phút
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--soft-2)]">
            <div
              className="h-full rounded-full bg-[var(--green)]"
              style={{ width: `${workoutGoalPct}%` }}
            />
          </div>
        </div>

        <div className="claret-card rounded-[26px] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--muted)]">Cân nặng gần nhất</span>
            <Scale className="h-4 w-4 text-[var(--blue)]" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-[var(--ink)] tabular-nums">
            {latestWeightKg ? `${latestWeightKg} kg` : '--'}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">Theo dõi chỉ số cơ thể định kỳ</p>
        </div>
      </div>

      {/* Main Bento: Sleep Station + 14-day Chart (7 cols) & Water + Exercise + Weight (5 cols) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className="claret-card rounded-[26px] p-5 xl:col-span-7">
          <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
            Giấc ngủ &{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              phục hồi 14 ngày
            </em>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Chạm chọn nhanh số giờ ngủ đêm qua và mức chất lượng giấc ngủ
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {SLEEP_OPTIONS.map((hrs) => {
              const active = todayMetric.sleepHours === hrs
              return (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => onPatchDailyMetric(todayIso, { sleepHours: hrs })}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold tabular-nums transition ${
                    active
                      ? 'bg-[var(--brand)] text-white shadow-sm'
                      : 'border border-[var(--line-2)] bg-[var(--soft)] text-[var(--ink-2)] hover:bg-[var(--soft-2)]'
                  }`}
                >
                  {hrs} giờ
                </button>
              )
            })}
          </div>

          {/* Sleep Quality 1..5 */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--muted)]">
              Chất lượng giấc ngủ:
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = (todayMetric.sleepQuality ?? 0) >= star
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => onPatchDailyMetric(todayIso, { sleepQuality: star })}
                    aria-label={`${star} sao`}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                      active
                        ? 'border-[var(--amber)] bg-[var(--amber-bg)] text-[var(--amber)]'
                        : 'border-[var(--line)] bg-[var(--soft)] text-[var(--muted)]'
                    }`}
                  >
                    <Star className="h-3.5 w-3.5 fill-current" />
                  </button>
                )
              })}
            </div>
          </div>

          {/* 14-day Sleep Bar Chart */}
          <div className="mt-6 rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-4">
            <div className="flex h-36 items-end justify-between gap-1.5">
              {last14Days.map((dt) => {
                const hrs = metricMap[dt]?.sleepHours ?? 0
                const heightPct = Math.min(100, Math.round((hrs / 10) * 100))
                const isShort = hrs > 0 && hrs < 6.5
                return (
                  <div
                    key={dt}
                    className="flex flex-1 flex-col items-center gap-1.5"
                    title={`${dt}: ${hrs > 0 ? `${hrs} giờ` : 'Chưa ghi'}`}
                  >
                    <div className="flex h-28 w-full items-end justify-center">
                      <div
                        className={`w-full max-w-[22px] rounded-t-full transition-all ${
                          hrs === 0
                            ? 'h-1.5 bg-[var(--line-2)]'
                            : isShort
                              ? 'bg-[var(--amber)]'
                              : 'bg-[var(--brand)]'
                        }`}
                        style={hrs > 0 ? { height: `${Math.max(12, heightPct)}%` } : undefined}
                      />
                    </div>
                    <span className="text-[10px] text-[var(--muted)] tabular-nums">
                      {dt.slice(8, 10)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Right Column: Water Station + Workout + Weight */}
        <div className="space-y-4 xl:col-span-5">
          {/* Hydration Quick Station */}
          <section className="claret-card rounded-[26px] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-medium text-[var(--ink)]">
                Trạm{' '}
                <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                  tiếp nước
                </em>
              </h2>
              <span className="text-xs font-bold tabular-nums text-[var(--blue)]">
                {todayMetric.waterMl} / 2.000 ml
              </span>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() =>
                  onPatchDailyMetric(todayIso, { waterMl: todayMetric.waterMl + 250 })
                }
                className="rounded-full bg-[var(--blue)] py-2 text-xs font-semibold text-white transition hover:brightness-110"
              >
                +250 ml
              </button>
              <button
                type="button"
                onClick={() =>
                  onPatchDailyMetric(todayIso, { waterMl: todayMetric.waterMl + 500 })
                }
                className="rounded-full bg-[var(--blue-bg)] py-2 text-xs font-semibold text-[var(--blue)] transition hover:brightness-105"
              >
                +500 ml
              </button>
              <button
                type="button"
                onClick={() => onPatchDailyMetric(todayIso, { waterMl: 2000 })}
                className="rounded-full border border-[var(--line-2)] bg-[var(--soft)] py-2 text-xs font-semibold text-[var(--ink-2)] hover:bg-[var(--soft-2)]"
              >
                Đủ 2L
              </button>
              <button
                type="button"
                onClick={() =>
                  onPatchDailyMetric(todayIso, {
                    waterMl: Math.max(0, todayMetric.waterMl - 250),
                  })
                }
                className="rounded-full border border-[var(--line)] bg-[var(--soft)] py-2 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
              >
                -250
              </button>
            </div>
          </section>

          {/* Workout Quick Logger */}
          <section className="claret-card rounded-[26px] p-5">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-[17px] font-medium text-[var(--ink)]">
                <Dumbbell className="h-4 w-4 text-[var(--green)]" />
                <span>
                  Vận động{' '}
                  <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                    hôm nay
                  </em>
                </span>
              </h2>
              <span className="text-xs font-bold tabular-nums text-[var(--green)]">
                {todayMetric.workoutMinutes} phút
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {WORKOUT_TYPES.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setSelectedWorkoutTag(tag)
                    onPatchDailyMetric(todayIso, { workoutNote: tag })
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    selectedWorkoutTag === tag
                      ? 'bg-[var(--brand)] text-white'
                      : 'border border-[var(--line)] bg-[var(--soft)] text-[var(--ink-2)] hover:bg-[var(--soft-2)]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2">
              {[15, 30, 45].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() =>
                    onPatchDailyMetric(todayIso, {
                      workoutMinutes: todayMetric.workoutMinutes + mins,
                      workoutNote: selectedWorkoutTag,
                    })
                  }
                  className="rounded-full bg-[var(--green-bg)] py-2 text-xs font-semibold text-[var(--green)] transition hover:brightness-105"
                >
                  +{mins}p
                </button>
              ))}
              <button
                type="button"
                onClick={() => onPatchDailyMetric(todayIso, { workoutMinutes: 0 })}
                className="rounded-full border border-[var(--line)] bg-[var(--soft)] py-2 text-xs font-medium text-[var(--muted)]"
              >
                Đặt 0
              </button>
            </div>
          </section>

          {/* Weight Quick Entry */}
          <section className="claret-card rounded-[26px] p-5">
            <h2 className="text-[17px] font-medium text-[var(--ink)]">
              Cập nhật{' '}
              <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                cân nặng
              </em>
            </h2>
            <form onSubmit={handleSaveWeight} className="mt-3 flex items-center gap-2">
              <input
                type="number"
                step="0.1"
                min="25"
                max="250"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder={latestWeightKg ? `${latestWeightKg} kg` : 'Ví dụ: 65.5'}
                className="h-10 flex-1 rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-4 text-xs text-[var(--ink)] tabular-nums placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 rounded-full bg-[var(--brand)] px-5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
              >
                Lưu số cân
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  )
}
