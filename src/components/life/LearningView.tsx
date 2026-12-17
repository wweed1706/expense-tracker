import { BookOpen, CheckCircle2, GraduationCap, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { COLOR_PRESETS } from '../../data/mockData'
import type { LearningItem, LearningKind, LearningStatus } from '../../types/life'

interface LearningViewProps {
  items: LearningItem[]
  onSaveItem: (item: LearningItem, isEdit: boolean) => void
  onDeleteItem: (id: string) => void
}

const KIND_LABELS: Record<LearningKind, string> = {
  book: 'Sách',
  course: 'Khóa học',
  skill: 'Kỹ năng',
}

export function LearningView({ items, onSaveItem, onDeleteItem }: LearningViewProps) {
  const [filterStatus, setFilterStatus] = useState<LearningStatus | 'all'>('active')
  const [kind, setKind] = useState<LearningKind>('book')
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [target, setTarget] = useState('300')

  const defaultUnitForKind = (k: LearningKind) =>
    k === 'book' ? 'trang' : k === 'course' ? 'bài' : 'buổi'

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const targetNum = Math.max(1, Number(target) || 100)
    onSaveItem(
      {
        id: `lrn-${Date.now()}`,
        kind,
        title: title.trim(),
        authorOrSource: author.trim() || undefined,
        status: 'active',
        progressCurrent: 0,
        progressTarget: targetNum,
        unit: defaultUnitForKind(kind),
        studyMinutes: 0,
        color: COLOR_PRESETS[items.length % COLOR_PRESETS.length],
      },
      false,
    )
    setTitle('')
    setAuthor('')
  }

  const activeCount = items.filter((i) => i.status === 'active').length
  const completedCount = items.filter((i) => i.status === 'completed').length
  const totalHours = (
    items.reduce((sum, i) => sum + i.studyMinutes, 0) / 60
  ).toFixed(1)

  const filtered = items.filter((i) =>
    filterStatus === 'all' ? true : i.status === filterStatus,
  )

  return (
    <div className="space-y-4">
      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="claret-card-brand rounded-[26px] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/80">Đang học & đọc</span>
            <BookOpen className="h-4 w-4 text-white" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-white tabular-nums">
            {activeCount} mục
          </p>
          <p className="mt-1 text-xs text-white/75">
            Cộng nhanh số trang/bài mỗi ngày chỉ với 1 chạm
          </p>
        </div>

        <div className="claret-card rounded-[26px] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--muted)]">Đã hoàn thành</span>
            <GraduationCap className="h-4 w-4 text-[var(--green)]" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-[var(--ink)] tabular-nums">
            {completedCount} mục
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">Sách, khóa học & kỹ năng đã chinh phục</p>
        </div>

        <div className="claret-card rounded-[26px] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--muted)]">Tổng giờ tích lũy</span>
            <Sparkles className="h-4 w-4 text-[var(--brand)]" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-[var(--ink)] tabular-nums">
            {totalHours} giờ
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">Đầu tư lãi kép cho bản thân</p>
        </div>
      </div>

      {/* Filter + Grid + Creator */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className="claret-card rounded-[28px] p-5 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
              Thư viện{' '}
              <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                sách & kỹ năng
              </em>
            </h2>

            <div className="flex rounded-full border border-[var(--line)] bg-[var(--soft)] p-1 text-xs">
              {(
                [
                  { id: 'active', label: 'Đang theo đuổi' },
                  { id: 'completed', label: 'Hoàn thành' },
                  { id: 'all', label: 'Tất cả' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterStatus(tab.id)}
                  className={`rounded-full px-3 py-1 font-semibold transition ${
                    filterStatus === tab.id
                      ? 'bg-[var(--brand)] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {filtered.length === 0 ? (
              <div className="col-span-2 rounded-[20px] bg-[var(--soft)] py-10 text-center text-xs text-[var(--muted)]">
                Chưa có cuốn sách hay khóa học nào trong mục này.
              </div>
            ) : (
              filtered.map((item) => {
                const pct = Math.min(
                  100,
                  Math.round(
                    (item.progressCurrent / Math.max(1, item.progressTarget)) * 100,
                  ),
                )
                const stepSmall = item.kind === 'book' ? 10 : 1
                const stepLarge = item.kind === 'book' ? 25 : 3

                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-[22px] border border-[var(--line)] bg-[var(--soft)] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-white"
                          style={{ backgroundColor: item.color }}
                        >
                          {KIND_LABELS[item.kind]}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label={`Xóa ${item.title}`}
                          className="text-[var(--muted)] hover:text-[var(--red)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="mt-2 text-sm font-semibold text-[var(--ink)]">
                        {item.title}
                      </p>
                      {item.authorOrSource && (
                        <p className="text-[11px] text-[var(--muted)]">
                          {item.authorOrSource}
                        </p>
                      )}

                      <div className="mt-2.5 flex items-center justify-between text-xs">
                        <span className="font-bold tabular-nums text-[var(--brand)]">
                          {item.progressCurrent} / {item.progressTarget} {item.unit} ({pct}%)
                        </span>
                        <span className="text-[11px] text-[var(--muted)] tabular-nums">
                          {item.studyMinutes} phút
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--soft-2)]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>

                    {item.status !== 'completed' && (
                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const nextCur = Math.min(
                              item.progressTarget,
                              item.progressCurrent + stepSmall,
                            )
                            onSaveItem(
                              {
                                ...item,
                                progressCurrent: nextCur,
                                studyMinutes: item.studyMinutes + 15,
                                status:
                                  nextCur >= item.progressTarget ? 'completed' : 'active',
                              },
                              true,
                            )
                          }}
                          className="flex-1 rounded-full bg-[var(--soft-2)] py-1.5 text-[11px] font-semibold tabular-nums text-[var(--ink)] hover:bg-[var(--soft-3)]"
                        >
                          +{stepSmall} {item.unit}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextCur = Math.min(
                              item.progressTarget,
                              item.progressCurrent + stepLarge,
                            )
                            onSaveItem(
                              {
                                ...item,
                                progressCurrent: nextCur,
                                studyMinutes: item.studyMinutes + 30,
                                status:
                                  nextCur >= item.progressTarget ? 'completed' : 'active',
                              },
                              true,
                            )
                          }}
                          className="flex-1 rounded-full bg-[var(--soft-2)] py-1.5 text-[11px] font-semibold tabular-nums text-[var(--ink)] hover:bg-[var(--soft-3)]"
                        >
                          +{stepLarge} {item.unit}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onSaveItem(
                              {
                                ...item,
                                progressCurrent: item.progressTarget,
                                status: 'completed',
                              },
                              true,
                            )
                          }
                          title="Đánh dấu hoàn thành"
                          className="inline-flex items-center justify-center rounded-full bg-[var(--green-bg)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--green)]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </section>

        {/* Add Book / Course / Skill */}
        <section className="claret-card rounded-[28px] p-5 xl:col-span-4">
          <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
            Thêm{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              mục học tập
            </em>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Theo dõi cuốn sách, khóa học hoặc kỹ năng mới
          </p>

          <form onSubmit={handleCreate} className="mt-4 space-y-3">
            <div className="grid grid-cols-3 gap-1.5 rounded-full border border-[var(--line)] bg-[var(--soft)] p-1 text-xs">
              {(['book', 'course', 'skill'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setKind(k)
                    setTarget(k === 'book' ? '300' : k === 'course' ? '20' : '30')
                  }}
                  className={`rounded-full py-1.5 font-semibold transition ${
                    kind === k
                      ? 'bg-[var(--brand)] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {KIND_LABELS[k]}
                </button>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-2)]">
                Tiêu đề
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  kind === 'book'
                    ? 'Tên cuốn sách...'
                    : kind === 'course'
                      ? 'Tên khóa học...'
                      : 'Kỹ năng cần rèn...'
                }
                className="h-10 w-full rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-2)]">
                Tác giả / Nguồn (tùy chọn)
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Ví dụ: Cal Newport, Coursera..."
                className="h-10 w-full rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-2)]">
                Tổng số {defaultUnitForKind(kind)}
              </label>
              <input
                type="number"
                min="1"
                required
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="h-10 w-full rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-3.5 text-xs text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--brand)] px-4 text-xs font-semibold text-white shadow-md shadow-[var(--brand)]/25 transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm vào thư viện</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
