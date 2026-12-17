import { BatteryCharging, CheckCircle2, Heart, NotebookPen, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { offsetDateIso } from '../../data/lifeMockData'
import type { DailyMetric } from '../../types/life'

interface JournalViewProps {
  todayIso: string
  dailyMetrics: DailyMetric[]
  avgMood7d: number
  avgEnergy7d: number
  onPatchDailyMetric: (
    date: string,
    patch: Partial<Omit<DailyMetric, 'date'>>,
  ) => void
}

const MOODS = [
  { value: 1, emoji: '😔', label: 'Nặng nề' },
  { value: 2, emoji: '😕', label: 'Hơi xuống' },
  { value: 3, emoji: '🙂', label: 'Bình ổn' },
  { value: 4, emoji: '😊', label: 'Tích cực' },
  { value: 5, emoji: '🤩', label: 'Hứng khởi' },
]

export function JournalView({
  todayIso,
  dailyMetrics,
  avgMood7d,
  avgEnergy7d,
  onPatchDailyMetric,
}: JournalViewProps) {
  const [selectedDate, setSelectedDate] = useState(todayIso)
  const [savedNotice, setSavedNotice] = useState(false)

  const metricByDate: Record<string, DailyMetric> = {}
  for (const m of dailyMetrics) {
    metricByDate[m.date] = m
  }

  const activeMetric: DailyMetric = metricByDate[selectedDate] ?? {
    date: selectedDate,
    waterMl: 0,
    workoutMinutes: 0,
  }

  const [draftTitle, setDraftTitle] = useState(activeMetric.journalTitle ?? '')
  const [draftGratitude, setDraftGratitude] = useState(activeMetric.gratitude ?? '')
  const [draftEntry, setDraftEntry] = useState(activeMetric.journalEntry ?? '')

  const handleSelectDate = (nextDate: string) => {
    setSelectedDate(nextDate)
    const m = metricByDate[nextDate]
    setDraftTitle(m?.journalTitle ?? '')
    setDraftGratitude(m?.gratitude ?? '')
    setDraftEntry(m?.journalEntry ?? '')
    setSavedNotice(false)
  }

  const handleSaveJournal = (e: React.FormEvent) => {
    e.preventDefault()
    onPatchDailyMetric(selectedDate, {
      journalTitle: draftTitle.trim() || undefined,
      gratitude: draftGratitude.trim() || undefined,
      journalEntry: draftEntry.trim() || undefined,
    })
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2500)
  }

  const last14Dates = Array.from({ length: 14 }, (_, i) => offsetDateIso(-(13 - i)))
  const pastJournals = dailyMetrics
    .filter((m) => m.journalTitle || m.journalEntry || m.gratitude)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 12)

  return (
    <div className="space-y-4">
      {/* Top Wellbeing Summary + 14-day Mood Rhythm */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="claret-card-brand flex flex-col justify-between rounded-[26px] p-5 xl:col-span-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
              <Heart className="h-3.5 w-3.5" />
              Sức khỏe tinh thần 7 ngày
            </span>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-[18px] bg-white/12 p-3">
                <p className="text-[11px] text-white/80">Tâm trạng TB</p>
                <p className="mt-1 text-2xl font-bold text-white tabular-nums">
                  {avgMood7d > 0 ? `${avgMood7d}/5` : '--'}
                </p>
              </div>
              <div className="rounded-[18px] bg-white/12 p-3">
                <p className="text-[11px] text-white/80">Năng lượng TB</p>
                <p className="mt-1 text-2xl font-bold text-white tabular-nums">
                  {avgEnergy7d > 0 ? `${avgEnergy7d}/5` : '--'}
                </p>
              </div>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-white/80">
            Dành 2 phút phản tư cuối ngày giúp giải tỏa căng thẳng và nhận diện rõ những điều
            mang lại năng lượng tích cực cho bạn.
          </p>
        </div>

        {/* 14-Day Mood Chart */}
        <section className="claret-card rounded-[26px] p-5 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
                Biểu đồ{' '}
                <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                  cảm xúc 14 ngày
                </em>
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Nhấn vào cột ngày bất kỳ để mở và chỉnh sửa nhật ký ngày hôm đó
              </p>
            </div>
          </div>

          <div className="mt-4 flex h-32 items-end justify-between gap-1.5 rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-3.5">
            {last14Dates.map((dt) => {
              const mood = metricByDate[dt]?.mood ?? 0
              const heightPct = mood > 0 ? mood * 20 : 10
              const isSelected = dt === selectedDate
              return (
                <button
                  key={dt}
                  type="button"
                  onClick={() => handleSelectDate(dt)}
                  title={`${dt}: Mood ${mood > 0 ? `${mood}/5` : 'Chưa chấm'}`}
                  className="flex flex-1 flex-col items-center gap-1.5"
                >
                  <div className="flex h-20 w-full items-end justify-center">
                    <div
                      className={`w-full max-w-[20px] rounded-t-full transition-all ${
                        mood === 0
                          ? 'bg-[var(--line-2)]'
                          : mood >= 4
                            ? 'bg-[var(--green)]'
                            : mood === 3
                              ? 'bg-[var(--brand)]'
                              : 'bg-[var(--amber)]'
                      } ${isSelected ? 'ring-2 ring-[var(--ink)]' : ''}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`text-[10px] tabular-nums ${
                      isSelected
                        ? 'font-bold text-[var(--brand)]'
                        : 'text-[var(--muted)]'
                    }`}
                  >
                    {dt.slice(8, 10)}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      </div>

      {/* Main Editor (7 cols) + Journal Timeline (5 cols) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className="claret-card rounded-[28px] p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
              <NotebookPen className="h-4 w-4 text-[var(--brand)]" />
              <span>
                Nhật ký ngày{' '}
                <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                  {selectedDate === todayIso ? 'hôm nay' : selectedDate}
                </em>
              </span>
            </h2>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && handleSelectDate(e.target.value)}
              className="h-9 rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-3 text-xs text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
            />
          </div>

          {/* 1-Tap Mood & Energy Check-in */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-3">
              <span className="text-[11px] font-semibold text-[var(--ink-2)]">
                Tâm trạng ({activeMetric.mood ?? '--'}/5)
              </span>
              <div className="mt-2 grid grid-cols-5 gap-1">
                {MOODS.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() =>
                      onPatchDailyMetric(selectedDate, { mood: m.value })
                    }
                    title={m.label}
                    className={`rounded-[12px] py-1.5 text-base transition ${
                      activeMetric.mood === m.value
                        ? 'bg-[var(--brand)] text-white shadow-xs'
                        : 'bg-[var(--soft-2)] hover:bg-[var(--soft-3)]'
                    }`}
                  >
                    {m.emoji}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-3">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--ink-2)]">
                <BatteryCharging className="h-3.5 w-3.5 text-[var(--green)]" />
                Năng lượng ({activeMetric.energy ?? '--'}/5)
              </span>
              <div className="mt-2 grid grid-cols-5 gap-1">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() =>
                      onPatchDailyMetric(selectedDate, { energy: lvl })
                    }
                    className={`rounded-[12px] py-1.5 text-xs font-bold tabular-nums transition ${
                      (activeMetric.energy ?? 0) >= lvl
                        ? 'bg-[var(--green)] text-white'
                        : 'bg-[var(--soft-2)] text-[var(--muted)]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Reflection Form */}
          <form onSubmit={handleSaveJournal} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-2)]">
                Điểm sáng / Chủ đề của ngày
              </label>
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="Ví dụ: Hoàn thành dự án lớn & chạy bộ 5km"
                className="h-10 w-full rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-4 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-2)]">
                Điều mình biết ơn hôm nay
              </label>
              <input
                type="text"
                value={draftGratitude}
                onChange={(e) => setDraftGratitude(e.target.value)}
                placeholder="Một điều nhỏ khiến bạn thấy trân trọng..."
                className="h-10 w-full rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-4 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-2)]">
                Ghi chú phản tư cuối ngày
              </label>
              <textarea
                rows={4}
                value={draftEntry}
                onChange={(e) => setDraftEntry(e.target.value)}
                placeholder="Hôm nay điều gì diễn ra tốt? Điều gì mình có thể làm tốt hơn vào ngày mai?"
                className="w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] p-3.5 text-xs leading-relaxed text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              {savedNotice ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--green)]">
                  <CheckCircle2 className="h-4 w-4" />
                  Đã lưu nhật ký!
                </span>
              ) : (
                <span className="text-[11px] text-[var(--muted)]">
                  Tự động đồng bộ riêng tư trên tài khoản của bạn
                </span>
              )}

              <button
                type="submit"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--brand)] px-5 text-xs font-semibold text-white shadow-md shadow-[var(--brand)]/25 transition hover:brightness-110"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Lưu nhật ký</span>
              </button>
            </div>
          </form>
        </section>

        {/* Recent Entries Timeline */}
        <section className="claret-card rounded-[28px] p-5 xl:col-span-5">
          <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
            Dòng thời gian{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              phản tư
            </em>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Nhấn vào một ngày để xem lại hoặc viết tiếp
          </p>

          <ul className="claret-scroll mt-4 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {pastJournals.length === 0 ? (
              <li className="rounded-[20px] bg-[var(--soft)] py-10 text-center text-xs text-[var(--muted)]">
                Chưa có trang nhật ký nào được lưu.
              </li>
            ) : (
              pastJournals.map((entry) => {
                const moodObj = MOODS.find((m) => m.value === entry.mood)
                return (
                  <li key={entry.date}>
                    <button
                      type="button"
                      onClick={() => handleSelectDate(entry.date)}
                      className={`w-full rounded-[20px] border p-3.5 text-left transition ${
                        entry.date === selectedDate
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)]/35'
                          : 'border-[var(--line)] bg-[var(--soft)] hover:bg-[var(--soft-2)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold tabular-nums text-[var(--brand)]">
                          {entry.date}
                        </span>
                        <span className="text-xs">
                          {moodObj ? `${moodObj.emoji} ${moodObj.label}` : ''}
                        </span>
                      </div>
                      {entry.journalTitle && (
                        <p className="mt-1 text-xs font-semibold text-[var(--ink)]">
                          {entry.journalTitle}
                        </p>
                      )}
                      {entry.journalEntry && (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--muted)]">
                          {entry.journalEntry}
                        </p>
                      )}
                      {entry.gratitude && (
                        <p className="mt-1 truncate text-[11px] italic text-[var(--ink-2)]">
                          ♥ {entry.gratitude}
                        </p>
                      )}
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </section>
      </div>
    </div>
  )
}
