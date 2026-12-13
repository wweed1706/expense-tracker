import {
  ArrowLeftRight,
  Camera,
  CornerDownLeft,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { getCategoryMeta } from '../data/mockData'
import type {
  CategoryId,
  CategoryMeta,
  Transaction,
  Wallet,
} from '../types/transaction'
import { formatCurrency } from '../utils/format'
import { parseQuickAddVietnamese } from '../utils/quickAddParser'

interface QuickAddBarProps {
  categories: CategoryMeta[]
  categoryMap: Record<CategoryId, CategoryMeta>
  wallets: Wallet[]
  walletMap: Record<string, Wallet>
  onQuickSave: (tx: Omit<Transaction, 'id'>) => void
  onOpenPrefilledModal: (draft: Omit<Transaction, 'id'>) => void
  onOpenReceiptScanner: () => void
}

const EXAMPLE_PROMPTS = [
  'cà phê highlands 65k momo',
  'ăn trưa cơm tấm 55k tiền mặt',
  'chuyển 2tr từ ngân hàng sang momo',
  'lương 20tr ngân hàng hôm nay',
]

export function QuickAddBar({
  categories,
  categoryMap,
  wallets,
  walletMap,
  onQuickSave,
  onOpenPrefilledModal,
  onOpenReceiptScanner,
}: QuickAddBarProps) {
  const [text, setText] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)

  const parsed = useMemo(() => {
    if (!text.trim()) return null
    return parseQuickAddVietnamese(text, categories, wallets)
  }, [text, categories, wallets])

  const canSubmit = Boolean(
    parsed &&
      parsed.amount &&
      parsed.amount > 0 &&
      (parsed.type !== 'transfer' ||
        (parsed.toWalletId && parsed.toWalletId !== parsed.walletId)),
  )

  const buildPayload = (): Omit<Transaction, 'id'> | null => {
    if (!parsed || !parsed.amount || parsed.amount <= 0) return null
    return {
      title: parsed.title,
      amount: parsed.amount,
      type: parsed.type,
      category: parsed.category,
      walletId: parsed.walletId,
      toWalletId: parsed.type === 'transfer' ? parsed.toWalletId : undefined,
      date: parsed.date,
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const payload = buildPayload()
    if (!payload) return
    onQuickSave(payload)
    setText('')
  }

  const handleEditDetails = () => {
    const payload = buildPayload()
    if (!payload) return
    onOpenPrefilledModal(payload)
    setText('')
  }

  const sourceWallet = parsed ? walletMap[parsed.walletId] : undefined
  const destWallet = parsed?.toWalletId ? walletMap[parsed.toWalletId] : undefined
  const catMeta = parsed ? getCategoryMeta(categoryMap, parsed.category) : undefined

  return (
    <section className="claret-card rounded-[24px] p-3 sm:px-4 sm:py-3.5">
      <form
        onSubmit={handleSubmit}
        className="flex flex-wrap items-center gap-2 sm:flex-nowrap"
      >
        <div className="relative flex flex-1 items-center">
          <Sparkles className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--brand)]" />
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder='Nhập nhanh 1 dòng: vd "cà phê 55k momo" hoặc "chuyển 2tr ngân hàng sang momo"...'
            aria-label="Nhập nhanh giao dịch bằng tiếng Việt"
            className="h-10 w-full rounded-full border border-[var(--line)] bg-[var(--soft)] pl-10 pr-4 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:bg-[var(--soft-3)] focus:outline-none sm:text-sm"
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--brand)] px-4 text-xs font-semibold text-white shadow-sm shadow-[var(--brand)]/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <CornerDownLeft className="h-3.5 w-3.5" />
            <span>Lưu nhanh</span>
          </button>

          <button
            type="button"
            onClick={onOpenReceiptScanner}
            title="Quét ảnh hóa đơn bằng AI Vision"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--line-2)] bg-[var(--soft-2)] px-3.5 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--soft-3)]"
          >
            <Camera className="h-3.5 w-3.5 text-[var(--brand)]" />
            <span className="hidden md:inline">Quét hóa đơn</span>
          </button>
        </div>
      </form>

      {/* Live NLP Preview Pills */}
      {parsed ? (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[var(--line)] bg-[var(--soft)] px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                parsed.type === 'income'
                  ? 'bg-[var(--green-bg)] text-[var(--green)]'
                  : parsed.type === 'transfer'
                    ? 'bg-[var(--blue-bg)] text-[var(--blue)]'
                    : 'bg-[var(--brand-soft)] text-[var(--brand)]'
              }`}
            >
              {parsed.type === 'transfer' && <ArrowLeftRight className="h-3 w-3" />}
              {parsed.type === 'income'
                ? 'Thu nhập'
                : parsed.type === 'transfer'
                  ? 'Chuyển ví'
                  : 'Chi tiêu'}
            </span>

            <span className="font-semibold text-[var(--ink)]">{parsed.title}</span>

            <span className="font-bold tabular-nums text-[var(--brand)]">
              {parsed.amount ? formatCurrency(parsed.amount) : 'Chưa rõ số tiền (vd: 55k, 1.5tr)'}
            </span>

            {parsed.type === 'transfer' ? (
              <span className="rounded-full bg-[var(--soft-2)] px-2 py-0.5 text-[11px] text-[var(--ink-2)]">
                {sourceWallet?.name ?? 'Ví nguồn'} → {destWallet?.name ?? 'Ví nhận'}
              </span>
            ) : (
              <>
                {catMeta && (
                  <span className="rounded-full bg-[var(--soft-2)] px-2 py-0.5 text-[11px] text-[var(--ink-2)]">
                    {catMeta.label}
                  </span>
                )}
                {sourceWallet && (
                  <span className="rounded-full border border-[var(--line)] px-2 py-0.5 text-[11px] text-[var(--muted)]">
                    {sourceWallet.name}
                  </span>
                )}
              </>
            )}

            <span className="text-[11px] tabular-nums text-[var(--muted)]">
              {parsed.date}
            </span>
          </div>

          {canSubmit && (
            <button
              type="button"
              onClick={handleEditDetails}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--line-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-2)] transition hover:bg-[var(--soft-2)]"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>Chỉnh chi tiết</span>
            </button>
          )}
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--muted)]">
          <span>Gợi ý:</span>
          {EXAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setText(sample)
                inputRef.current?.focus()
              }}
              className="rounded-full bg-[var(--soft)] px-2.5 py-0.5 text-[11px] text-[var(--ink-2)] transition hover:bg-[var(--soft-2)]"
            >
              “{sample}”
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
