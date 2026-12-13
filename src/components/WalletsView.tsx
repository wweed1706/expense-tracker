import {
  ArrowLeftRight,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { COLOR_PRESETS, WALLET_TYPE_META } from '../data/mockData'
import type { Wallet, WalletType } from '../types/transaction'
import type { WalletBalanceSummary } from '../utils/finance'
import { formatCurrency } from '../utils/format'
import { CurrencyInput } from './CurrencyInput'
import { WalletGlyph } from './WalletStrip'

interface WalletsViewProps {
  items: WalletBalanceSummary[]
  totalNetWorth: number
  onSaveWallet: (wallet: Wallet, isEdit: boolean) => void
  onDeleteWallet: (walletId: string) => void
  onOpenTransferModal: (sourceWalletId?: string) => void
  onFilterTransactionsByWallet: (walletId: string) => void
}

const WALLET_TYPES: WalletType[] = ['cash', 'bank', 'ewallet', 'credit']

export function WalletsView({
  items,
  totalNetWorth,
  onSaveWallet,
  onDeleteWallet,
  onOpenTransferModal,
  onFilterTransactionsByWallet,
}: WalletsViewProps) {
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)

  const [name, setName] = useState('')
  const [type, setType] = useState<WalletType>('bank')
  const [initialBalance, setInitialBalance] = useState('0')
  const [color, setColor] = useState(COLOR_PRESETS[0])

  const openCreateForm = () => {
    setEditingWallet(null)
    setName('')
    setType('bank')
    setInitialBalance('0')
    setColor(WALLET_TYPE_META.bank.defaultColor)
    setIsFormOpen(true)
  }

  const openEditForm = (wallet: Wallet) => {
    setEditingWallet(wallet)
    setName(wallet.name)
    setType(wallet.type)
    setInitialBalance(String(Math.max(0, wallet.initialBalance)))
    setColor(wallet.color)
    setIsFormOpen(true)
  }

  const handleTypeChange = (nextType: WalletType) => {
    setType(nextType)
    if (!editingWallet) {
      setColor(WALLET_TYPE_META[nextType].defaultColor)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const parsedInitial = Number(initialBalance) || 0
    const nextWallet: Wallet = {
      id: editingWallet?.id ?? `wallet-${Date.now()}`,
      name: name.trim(),
      type,
      initialBalance: parsedInitial,
      color,
      icon: WALLET_TYPE_META[type].defaultIcon,
      isDefault: editingWallet?.isDefault ?? false,
    }
    onSaveWallet(nextWallet, Boolean(editingWallet))
    setIsFormOpen(false)
  }

  return (
    <div className="space-y-4">
      {/* Total Net Worth Hero Banner */}
      <section className="claret-card-hero rounded-[28px] p-5 text-[var(--on-hero)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-white/75">
              Tổng tài sản ròng trên {items.length} ví
            </p>
            <p className="mt-1.5 text-[30px] font-semibold tracking-[-0.8px] tabular-nums text-white sm:text-[36px]">
              {formatCurrency(totalNetWorth)}
            </p>
            <p className="mt-1 text-xs text-white/70">
              Chuyển khoản giữa các ví tự động cập nhật số dư và không tính nhầm vào thu/chi
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenTransferModal()}
              disabled={items.length < 2}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-white/15 px-4 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/25 disabled:opacity-50"
            >
              <ArrowLeftRight className="h-4 w-4" />
              <span>Chuyển tiền giữa ví</span>
            </button>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-xs font-semibold text-[var(--brand)] shadow-md transition hover:brightness-95"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm ví mới</span>
            </button>
          </div>
        </div>
      </section>

      {/* Wallets Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map(({ wallet, currentBalance, totalIn, totalOut, transactionCount }) => (
          <article
            key={wallet.id}
            className="claret-card flex flex-col justify-between rounded-[26px] p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor: `${wallet.color}20`,
                      color: wallet.color,
                    }}
                  >
                    <WalletGlyph icon={wallet.icon} className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--ink)]">
                        {wallet.name}
                      </h3>
                      {wallet.isDefault && (
                        <span className="rounded-full bg-[var(--brand-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--brand)]">
                          Mặc định
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--muted)]">
                      {WALLET_TYPE_META[wallet.type].label} · {transactionCount} giao dịch
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditForm(wallet)}
                    aria-label={`Sửa ${wallet.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--soft-2)] hover:text-[var(--ink)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteWallet(wallet.id)}
                      aria-label={`Xóa ${wallet.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--red-bg)] hover:text-[var(--red)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <p className="text-[11px] font-medium text-[var(--muted)]">
                  Số dư hiện tại
                </p>
                <p
                  className={`mt-0.5 text-2xl font-bold tracking-[-0.5px] tabular-nums ${
                    currentBalance < 0 ? 'text-[var(--red)]' : 'text-[var(--ink)]'
                  }`}
                >
                  {formatCurrency(currentBalance)}
                </p>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 rounded-[16px] border border-[var(--line)] bg-[var(--soft)] p-2.5 text-xs">
                <div>
                  <p className="text-[10px] text-[var(--muted)]">Tổng vào</p>
                  <p className="font-semibold tabular-nums text-[var(--green)]">
                    +{formatCurrency(totalIn)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--muted)]">Tổng ra</p>
                  <p className="font-semibold tabular-nums text-[var(--brand)]">
                    -{formatCurrency(totalOut)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-[var(--line)] pt-3">
              <button
                type="button"
                onClick={() => onFilterTransactionsByWallet(wallet.id)}
                className="flex-1 rounded-full border border-[var(--line-2)] bg-[var(--soft)] py-1.5 text-xs font-medium text-[var(--ink-2)] transition hover:bg-[var(--soft-2)]"
              >
                Xem giao dịch
              </button>
              <button
                type="button"
                disabled={items.length < 2}
                onClick={() => onOpenTransferModal(wallet.id)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[var(--brand-soft)] py-1.5 text-xs font-semibold text-[var(--brand)] transition hover:brightness-95 disabled:opacity-50"
              >
                <ArrowLeftRight className="h-3 w-3" />
                <span>Chuyển đi</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Add / Edit Wallet Modal */}
      {isFormOpen && (
        <div
          className="claret-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsFormOpen(false)
          }}
        >
          <div className="claret-modal claret-modal-enter w-full max-w-md rounded-[30px] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-medium tracking-[-0.4px] text-[var(--ink)]">
                {editingWallet ? 'Chỉnh sửa' : 'Thêm'}{' '}
                <em className="font-serif-accent text-[1.1em] text-[var(--brand)]">
                  ví tiền
                </em>
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Đóng"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--soft)] text-[var(--muted)] hover:bg-[var(--soft-2)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--muted)]">
                  Tên ví / tài khoản
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: Vietcombank, MoMo, Tiền mặt..."
                  className="mt-1.5 w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--faint)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)]">
                  Loại nguồn tiền
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {WALLET_TYPES.map((wType) => {
                    const meta = WALLET_TYPE_META[wType]
                    const active = type === wType
                    return (
                      <button
                        key={wType}
                        type="button"
                        onClick={() => handleTypeChange(wType)}
                        className={`flex items-center gap-2 rounded-[16px] border px-3 py-2 text-xs font-medium transition ${
                          active
                            ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                            : 'border-[var(--line)] bg-[var(--soft)] text-[var(--ink-2)] hover:bg-[var(--soft-2)]'
                        }`}
                      >
                        <WalletGlyph icon={meta.defaultIcon} className="h-3.5 w-3.5" />
                        <span>{meta.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)]">
                  Số dư ban đầu (VND)
                </label>
                <div className="mt-1.5">
                  <CurrencyInput
                    value={initialBalance}
                    onValueChange={setInitialBalance}
                    showQuickThousand
                    placeholder="0"
                    className="w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] px-4 py-2.5 text-base font-semibold text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)]">
                  Màu đại diện
                </label>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setColor(preset)}
                      aria-label={`Chọn màu ${preset}`}
                      className={`h-7 w-7 rounded-full transition ${
                        color === preset
                          ? 'scale-110 ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--card-solid)]'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: preset }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="rounded-full border border-[var(--line-2)] px-4 py-2.5 text-sm font-medium text-[var(--ink-2)] transition hover:bg-[var(--soft)]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[var(--brand)] px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-[var(--brand)]/25 transition hover:brightness-110"
                >
                  {editingWallet ? 'Lưu thay đổi' : 'Tạo ví'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
