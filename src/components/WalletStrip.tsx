import {
  ArrowLeftRight,
  CreditCard,
  Landmark,
  Smartphone,
  Wallet as WalletIcon,
} from 'lucide-react'
import { WALLET_TYPE_META } from '../data/mockData'
import type { WalletIconName } from '../types/transaction'
import type { WalletBalanceSummary } from '../utils/finance'
import { formatCompactCurrency, formatCurrency } from '../utils/format'

export function WalletGlyph({
  icon,
  className = 'h-4 w-4',
}: {
  icon: WalletIconName
  className?: string
}) {
  if (icon === 'landmark') return <Landmark className={className} />
  if (icon === 'smartphone') return <Smartphone className={className} />
  if (icon === 'credit-card') return <CreditCard className={className} />
  return <WalletIcon className={className} />
}

interface WalletStripProps {
  items: WalletBalanceSummary[]
  totalNetWorth: number
  onSelectWallet: (walletId: string) => void
  onOpenWalletsTab: () => void
  onOpenTransferModal: () => void
}

export function WalletStrip({
  items,
  totalNetWorth,
  onSelectWallet,
  onOpenWalletsTab,
  onOpenTransferModal,
}: WalletStripProps) {
  return (
    <section className="claret-card rounded-[24px] p-3.5 sm:px-5 sm:py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            Nguồn tiền &{' '}
            <em className="font-serif-accent text-[1.12em] font-normal text-[var(--brand)]">
              ví
            </em>
          </h2>
          <span className="rounded-full bg-[var(--soft)] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[var(--ink-2)]">
            Tổng tài sản: {formatCurrency(totalNetWorth)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenTransferModal}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-3 text-xs font-semibold text-[var(--brand)] transition hover:brightness-95"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>Chuyển ví</span>
          </button>
          <button
            type="button"
            onClick={onOpenWalletsTab}
            className="inline-flex h-8 items-center rounded-full border border-[var(--line)] bg-[var(--soft)] px-3 text-xs font-medium text-[var(--ink-2)] transition hover:bg-[var(--soft-2)]"
          >
            Quản lý
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {items.map(({ wallet, currentBalance }) => (
          <button
            key={wallet.id}
            type="button"
            onClick={() => onSelectWallet(wallet.id)}
            className="group flex items-center gap-2.5 rounded-[18px] border border-[var(--line)] bg-[var(--soft)] px-3 py-2.5 text-left transition hover:border-[var(--line-2)] hover:bg-[var(--soft-2)]"
          >
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: `${wallet.color}20`,
                color: wallet.color,
              }}
            >
              <WalletGlyph icon={wallet.icon} className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[var(--ink)]">
                {wallet.name}
              </p>
              <p
                className={`truncate text-sm font-bold tabular-nums ${
                  currentBalance < 0 ? 'text-[var(--red)]' : 'text-[var(--ink)]'
                }`}
                title={formatCurrency(currentBalance)}
              >
                {formatCompactCurrency(currentBalance)}
              </p>
              <p className="text-[10px] text-[var(--muted)]">
                {WALLET_TYPE_META[wallet.type].label}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}
