import { AlertTriangle, ArrowRight, X } from 'lucide-react'
import { useState } from 'react'
import type { BudgetAlertItem } from '../utils/budgetAlerts'
import { formatCompactCurrency } from '../utils/format'

interface BudgetAlertBannerProps {
  alerts: BudgetAlertItem[]
  onOpenBudgetsTab: () => void
}

export function BudgetAlertBanner({
  alerts,
  onOpenBudgetsTab,
}: BudgetAlertBannerProps) {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed || alerts.length === 0) return null

  const hasDanger = alerts.some((a) => a.level === 'danger')
  const visibleAlerts = alerts.slice(0, 3)

  return (
    <section
      role="status"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-[22px] border px-4 py-3 text-xs ${
        hasDanger
          ? 'border-[var(--red)]/25 bg-[var(--red-bg)] text-[var(--red)]'
          : 'border-[var(--amber)]/30 bg-[var(--amber-bg)] text-[var(--amber)]'
      }`}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            {hasDanger ? 'Cảnh báo vượt ngân sách:' : 'Sắp chạm trần ngân sách:'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {visibleAlerts.map((item) => (
            <span
              key={item.id}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                item.level === 'danger'
                  ? 'bg-[var(--red)] text-white'
                  : 'bg-[var(--card-solid)]/80 text-[var(--ink)]'
              }`}
            >
              <span>{item.label}</span>
              <span>{item.usedPct}%</span>
              {item.overAmount > 0 && (
                <span className="opacity-90">
                  (vượt {formatCompactCurrency(item.overAmount)})
                </span>
              )}
            </span>
          ))}
          {alerts.length > 3 && (
            <span className="text-[11px] font-medium opacity-85">
              +{alerts.length - 3} mục khác
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenBudgetsTab}
          className="inline-flex h-7 items-center gap-1 rounded-full bg-[var(--card-solid)] px-3 text-[11px] font-semibold text-[var(--ink)] shadow-xs transition hover:brightness-95"
        >
          <span>Xem ngân sách</span>
          <ArrowRight className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Ẩn cảnh báo"
          className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-black/10"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  )
}
