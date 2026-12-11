import { formatCompactCurrency, formatCurrency } from '../utils/format'

export interface TrendPoint {
  key: string
  label: string
  fullLabel: string
  amount: number
}

interface DailySpendingChartProps {
  points: TrendPoint[]
  title: string
  accentWord: string
  subtitle: string
}

export function DailySpendingChart({
  points,
  title,
  accentWord,
  subtitle,
}: DailySpendingChartProps) {
  const maxVal = Math.max(0, ...points.map((p) => p.amount))
  const nonZeroPoints = points.filter((p) => p.amount > 0)
  const average =
    nonZeroPoints.length > 0
      ? Math.round(
          nonZeroPoints.reduce((sum, p) => sum + p.amount, 0) /
            nonZeroPoints.length,
        )
      : 0
  const peak = points.reduce<TrendPoint | null>(
    (best, p) => (p.amount > (best?.amount ?? 0) ? p : best),
    null,
  )

  const ceiling = maxVal > 0 ? Math.ceil(maxVal / 500_000) * 500_000 : 1_000_000
  const avgLineBottom = ceiling > 0 ? Math.min(100, Math.round((average / ceiling) * 100)) : 0
  const dense = points.length > 15

  return (
    <section className="claret-card rounded-[26px] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
            {title}{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              {accentWord}
            </em>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
          <span className="rounded-full bg-[var(--soft)] px-2.5 py-1 font-medium text-[var(--ink-2)]">
            TB: <strong className="text-[var(--ink)]">{formatCompactCurrency(average)}</strong>
          </span>
          {peak && peak.amount > 0 && (
            <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-1 font-semibold text-[var(--brand)]">
              Cao nhất: {peak.fullLabel} ({formatCompactCurrency(peak.amount)})
            </span>
          )}
        </div>
      </div>

      {maxVal === 0 ? (
        <div className="flex h-40 items-center justify-center text-xs text-[var(--muted)]">
          Chưa có dữ liệu chi tiêu trong khoảng thời gian này.
        </div>
      ) : (
        <div className="mt-5 flex gap-3">
          <div className="flex h-40 flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-[var(--muted)]">
            <span>{formatCompactCurrency(ceiling)}</span>
            <span>{formatCompactCurrency(ceiling * 0.5)}</span>
            <span>0</span>
          </div>

          <div className="relative flex-1">
            <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
              <div className="border-b border-dashed border-[var(--line)]" />
              <div className="border-b border-dashed border-[var(--line)]" />
              <div className="border-b border-dashed border-[var(--line)]" />
            </div>

            {average > 0 && (
              <div
                className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-[var(--brand)]/50"
                style={{ bottom: `calc(1.5rem + (100% - 1.5rem) * ${avgLineBottom / 100})` }}
              />
            )}

            <div
              className={`relative flex h-40 items-end pb-6 ${
                dense ? 'gap-[3px]' : 'gap-2 sm:gap-3'
              }`}
            >
              {points.map((point, idx) => {
                const heightPct =
                  point.amount > 0
                    ? Math.max(6, Math.round((point.amount / ceiling) * 100))
                    : 0
                const isPeak = peak?.key === point.key && point.amount > 0
                const showTick = !dense || idx === 0 || (idx + 1) % 5 === 0 || idx === points.length - 1

                return (
                  <div
                    key={point.key}
                    className="group relative flex h-full flex-1 flex-col items-center justify-end"
                  >
                    <div className="claret-modal pointer-events-none absolute -top-10 z-20 translate-y-1 whitespace-nowrap rounded-xl px-2.5 py-1 text-[11px] opacity-0 transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100">
                      <span className="font-medium text-[var(--muted)]">
                        {point.fullLabel}:{' '}
                      </span>
                      <span className="font-semibold text-[var(--ink)] tabular-nums">
                        {formatCurrency(point.amount)}
                      </span>
                    </div>

                    <div
                      className={`w-full rounded-t-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        dense ? 'max-w-[14px]' : 'max-w-[28px]'
                      } ${
                        isPeak
                          ? 'bg-[var(--brand)]'
                          : point.amount > 0
                            ? 'bg-[var(--brand-light)]/60 group-hover:bg-[var(--brand)]'
                            : 'bg-transparent'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />

                    {showTick && (
                      <span className="absolute -bottom-6 text-[10px] font-medium text-[var(--muted)] tabular-nums">
                        {point.label}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
