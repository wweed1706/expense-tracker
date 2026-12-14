import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  HandCoins,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { getDefaultWalletId } from '../data/mockData'
import type { DebtItem, DebtType, Wallet } from '../types/transaction'
import { summarizeDebts } from '../utils/finance'
import { formatCurrency, formatShortDate } from '../utils/format'
import { CurrencyInput } from './CurrencyInput'

interface DebtsViewProps {
  debts: DebtItem[]
  wallets: Wallet[]
  walletMap: Record<string, Wallet>
  onSaveDebt: (debt: DebtItem, isEdit: boolean) => void
  onDeleteDebt: (id: string) => void
  onRecordDebtPayment: (params: {
    debt: DebtItem
    payAmount: number
    walletId: string
    syncWallet: boolean
  }) => void
}

type StatusFilter = 'open' | 'overdue' | 'settled'

export function DebtsView({
  debts,
  wallets,
  walletMap,
  onSaveDebt,
  onDeleteDebt,
  onRecordDebtPayment,
}: DebtsViewProps) {
  const todayIso = new Date().toISOString().slice(0, 10)
  const summary = useMemo(() => summarizeDebts(debts, todayIso), [debts, todayIso])

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('open')
  const [typeFilter, setTypeFilter] = useState<'all' | DebtType>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Add / Edit Debt Modal state
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingDebt, setEditingDebt] = useState<DebtItem | null>(null)
  const [type, setType] = useState<DebtType>('lend')
  const [personName, setPersonName] = useState('')
  const [amount, setAmount] = useState('')
  const [walletId, setWalletId] = useState(() => getDefaultWalletId(wallets))
  const [dueDate, setDueDate] = useState('')
  const [note, setNote] = useState('')

  // Payment / Settle Modal state
  const [payingDebt, setPayingDebt] = useState<DebtItem | null>(null)
  const [payAmount, setPayAmount] = useState('')
  const [payWalletId, setPayWalletId] = useState(() => getDefaultWalletId(wallets))
  const [syncWallet, setSyncWallet] = useState(true)

  const filteredDebts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return debts.filter((d) => {
      const remaining = Math.max(0, d.amount - d.paidAmount)
      const isSettled = d.status === 'settled' || remaining === 0
      const isOverdue = !isSettled && Boolean(d.dueDate && d.dueDate < todayIso)

      if (statusFilter === 'open' && isSettled) return false
      if (statusFilter === 'settled' && !isSettled) return false
      if (statusFilter === 'overdue' && !isOverdue) return false
      if (typeFilter !== 'all' && d.type !== typeFilter) return false
      if (q) {
        const matchPerson = d.personName.toLowerCase().includes(q)
        const matchNote = d.note?.toLowerCase().includes(q) ?? false
        if (!matchPerson && !matchNote) return false
      }
      return true
    })
  }, [debts, statusFilter, typeFilter, searchQuery, todayIso])

  const openCreateModal = (initialType: DebtType = 'lend') => {
    setEditingDebt(null)
    setType(initialType)
    setPersonName('')
    setAmount('')
    setWalletId(getDefaultWalletId(wallets))
    setDueDate('')
    setNote('')
    setIsFormOpen(true)
  }

  const openEditModal = (debt: DebtItem) => {
    setEditingDebt(debt)
    setType(debt.type)
    setPersonName(debt.personName)
    setAmount(String(debt.amount))
    setWalletId(debt.walletId ?? getDefaultWalletId(wallets))
    setDueDate(debt.dueDate ?? '')
    setNote(debt.note ?? '')
    setIsFormOpen(true)
  }

  const openPaymentModal = (debt: DebtItem, fullSettle: boolean) => {
    const remaining = Math.max(0, debt.amount - debt.paidAmount)
    setPayingDebt(debt)
    setPayAmount(fullSettle ? String(remaining) : '')
    setPayWalletId(debt.walletId ?? getDefaultWalletId(wallets))
    setSyncWallet(true)
  }

  const handleSubmitDebt = (e: React.FormEvent) => {
    e.preventDefault()
    const parsedAmount = Number(amount)
    if (!personName.trim() || !parsedAmount || parsedAmount <= 0) return

    const paid = editingDebt ? Math.min(editingDebt.paidAmount, parsedAmount) : 0
    const nextDebt: DebtItem = {
      id: editingDebt?.id ?? `debt-${Date.now()}`,
      type,
      personName: personName.trim(),
      amount: parsedAmount,
      paidAmount: paid,
      walletId,
      dueDate: dueDate || undefined,
      note: note.trim() || undefined,
      status: paid >= parsedAmount ? 'settled' : 'open',
    }
    onSaveDebt(nextDebt, Boolean(editingDebt))
    setIsFormOpen(false)
  }

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!payingDebt) return
    const remaining = Math.max(0, payingDebt.amount - payingDebt.paidAmount)
    const parsedPay = Math.min(remaining, Number(payAmount) || 0)
    if (parsedPay <= 0) return

    onRecordDebtPayment({
      debt: payingDebt,
      payAmount: parsedPay,
      walletId: payWalletId,
      syncWallet,
    })
    setPayingDebt(null)
  }

  return (
    <div className="space-y-4">
      {/* 3 KPI Summary Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="claret-card-brand rounded-[26px] p-5 text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/80">
              Vị thế nợ ròng
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
              <HandCoins className="h-4 w-4 text-white" />
            </div>
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tracking-[-0.7px] tabular-nums">
            {summary.netDebtPosition >= 0 ? '+' : ''}
            {formatCurrency(summary.netDebtPosition)}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-white/85">
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium">
              {summary.openCount} khoản đang mở
            </span>
            {summary.overdueCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 font-semibold text-[#2e0612]">
                <AlertTriangle className="h-3 w-3" />
                {summary.overdueCount} quá hạn
              </span>
            )}
          </div>
        </div>

        <div className="claret-card rounded-[26px] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--muted)]">
              Phải thu (Cho vay)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--green-bg)] text-[var(--green)]">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tracking-[-0.7px] text-[var(--green)] tabular-nums">
            {formatCurrency(summary.totalToReceive)}
          </p>
          <p className="mt-3 text-xs text-[var(--muted)]">
            Tiền bạn bè / đối tác đang nợ bạn
          </p>
        </div>

        <div className="claret-card rounded-[26px] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--muted)]">
              Phải trả (Đi vay)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--red-bg)] text-[var(--red)]">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tracking-[-0.7px] text-[var(--red)] tabular-nums">
            {formatCurrency(summary.totalToPay)}
          </p>
          <p className="mt-3 text-xs text-[var(--muted)]">
            Khoản bạn cần trả hoặc ứng trước
          </p>
        </div>
      </section>

      {/* Filter Toolbar + List */}
      <section className="claret-card rounded-[26px] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--soft)] p-1">
              {(
                [
                  { id: 'open', label: `Đang mở (${summary.openCount})` },
                  { id: 'overdue', label: `Quá hạn (${summary.overdueCount})` },
                  { id: 'settled', label: `Đã tất toán (${summary.settledCount})` },
                ] as { id: StatusFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    statusFilter === tab.id
                      ? 'bg-[var(--solid)] text-[var(--on-solid)] shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--soft)] p-1">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'lend', label: 'Cho vay' },
                  { id: 'borrow', label: 'Đi vay' },
                ] as { id: 'all' | DebtType; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    typeFilter === t.id
                      ? 'bg-[var(--brand)] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo tên..."
                className="h-9 w-44 rounded-full border border-[var(--line)] bg-[var(--soft)] pl-8 pr-3 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => openCreateModal('lend')}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--brand)] px-4 text-xs font-semibold text-white shadow-sm shadow-[var(--brand)]/25 transition hover:brightness-110"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ghi sổ nợ</span>
            </button>
          </div>
        </div>

        {filteredDebts.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[var(--ink)]">
              Chưa có khoản nợ nào trong mục này
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Bấm &ldquo;Ghi sổ nợ&rdquo; để theo dõi khoản cho vay hoặc đi vay và nhận nhắc hạn trả.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredDebts.map((debt) => {
              const remaining = Math.max(0, debt.amount - debt.paidAmount)
              const isSettled = debt.status === 'settled' || remaining === 0
              const isOverdue =
                !isSettled && Boolean(debt.dueDate && debt.dueDate < todayIso)
              const pct =
                debt.amount > 0
                  ? Math.min(100, Math.round((debt.paidAmount / debt.amount) * 100))
                  : 0
              const isLend = debt.type === 'lend'
              const walletName = debt.walletId
                ? walletMap[debt.walletId]?.name
                : undefined

              return (
                <article
                  key={debt.id}
                  className="flex flex-col justify-between rounded-[22px] border border-[var(--line)] bg-[var(--soft)] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            isLend
                              ? 'bg-[var(--green-bg)] text-[var(--green)]'
                              : 'bg-[var(--red-bg)] text-[var(--red)]'
                          }`}
                        >
                          {isLend ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-sm font-semibold text-[var(--ink)]">
                              {debt.personName}
                            </h3>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                isLend
                                  ? 'bg-[var(--green-bg)] text-[var(--green)]'
                                  : 'bg-[var(--red-bg)] text-[var(--red)]'
                              }`}
                            >
                              {isLend ? 'Cho vay' : 'Đi vay'}
                            </span>
                            {isOverdue && (
                              <span className="rounded-full bg-[var(--red)] px-2 py-0.5 text-[10px] font-semibold text-white">
                                Quá hạn
                              </span>
                            )}
                            {isSettled && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--green-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--green)]">
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                Đã tất toán
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
                            {debt.dueDate && (
                              <span
                                className={`inline-flex items-center gap-1 tabular-nums ${
                                  isOverdue ? 'font-semibold text-[var(--red)]' : ''
                                }`}
                              >
                                <Calendar className="h-3 w-3" />
                                Hạn: {formatShortDate(debt.dueDate)}
                              </span>
                            )}
                            {walletName && <span>• {walletName}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(debt)}
                          aria-label={`Sửa khoản nợ ${debt.personName}`}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--soft-2)] hover:text-[var(--ink)]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDebt(debt.id)}
                          aria-label={`Xóa khoản nợ ${debt.personName}`}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--red-bg)] hover:text-[var(--red)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between gap-2">
                      <div>
                        <p className="text-[10px] text-[var(--muted)]">
                          {isSettled ? 'Tổng giá trị' : 'Còn lại'}
                        </p>
                        <p
                          className={`text-lg font-bold tabular-nums ${
                            isLend ? 'text-[var(--green)]' : 'text-[var(--ink)]'
                          }`}
                        >
                          {formatCurrency(isSettled ? debt.amount : remaining)}
                        </p>
                      </div>
                      <p className="text-xs text-[var(--muted)] tabular-nums">
                        Đã {isLend ? 'thu' : 'trả'} {formatCurrency(debt.paidAmount)} /{' '}
                        {formatCurrency(debt.amount)}
                      </p>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--soft-2)]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isLend ? 'bg-[var(--green)]' : 'bg-[var(--brand)]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {debt.note && (
                      <p className="mt-2 text-xs text-[var(--muted)]">{debt.note}</p>
                    )}
                  </div>

                  {!isSettled && (
                    <div className="mt-3 flex items-center gap-2 border-t border-[var(--line)] pt-3">
                      <button
                        type="button"
                        onClick={() => openPaymentModal(debt, false)}
                        className="flex-1 rounded-full border border-[var(--line-2)] bg-[var(--card-solid)]/70 py-1.5 text-xs font-medium text-[var(--ink-2)] transition hover:bg-[var(--soft-2)]"
                      >
                        {isLend ? 'Thu một phần' : 'Trả một phần'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openPaymentModal(debt, true)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[var(--brand)] py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Tất toán</span>
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* Add / Edit Debt Modal */}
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
                {editingDebt ? 'Sửa' : 'Ghi'}{' '}
                <em className="font-serif-accent text-[1.1em] text-[var(--brand)]">
                  sổ nợ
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

            <form onSubmit={handleSubmitDebt} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-full border border-[var(--line)] bg-[var(--soft)] p-1">
                <button
                  type="button"
                  onClick={() => setType('lend')}
                  className={`rounded-full py-2 text-xs font-semibold transition ${
                    type === 'lend'
                      ? 'bg-[var(--green)] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  Cho vay (Phải thu)
                </button>
                <button
                  type="button"
                  onClick={() => setType('borrow')}
                  className={`rounded-full py-2 text-xs font-semibold transition ${
                    type === 'borrow'
                      ? 'bg-[var(--brand)] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  Đi vay (Phải trả)
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)]">
                  {type === 'lend' ? 'Người vay' : 'Chủ nợ / Người cho vay'}
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="Ví dụ: Minh, Lan, Nhóm ăn trưa..."
                  className="mt-1.5 w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)]">
                  Số tiền (VND)
                </label>
                <div className="mt-1.5">
                  <CurrencyInput
                    required
                    value={amount}
                    onValueChange={setAmount}
                    showQuickThousand
                    placeholder="Ví dụ: 1,000,000"
                    className="w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] px-4 py-2.5 text-base font-semibold text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)]">
                    Ví liên quan
                  </label>
                  <select
                    value={walletId}
                    onChange={(e) => setWalletId(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-[18px] border border-[var(--line-2)] bg-[var(--soft)] px-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                  >
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id} className="bg-[var(--card-solid)]">
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted)]">
                    Ngày hẹn trả (tùy chọn)
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-[18px] border border-[var(--line-2)] bg-[var(--soft)] px-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)]">
                  Ghi chú (tùy chọn)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ví dụ: Ứng tiền vé xem phim..."
                  className="mt-1.5 w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] px-4 py-2 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="rounded-full border border-[var(--line-2)] px-4 py-2 text-xs font-medium text-[var(--ink-2)]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[var(--brand)] px-5 py-2 text-xs font-semibold text-white shadow-sm shadow-[var(--brand)]/25"
                >
                  {editingDebt ? 'Lưu thay đổi' : 'Lưu vào sổ nợ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Partial Payment / Settle Modal */}
      {payingDebt && (
        <div
          className="claret-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPayingDebt(null)
          }}
        >
          <div className="claret-modal claret-modal-enter w-full max-w-sm rounded-[28px] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[var(--ink)]">
                {payingDebt.type === 'lend' ? 'Thu nợ từ' : 'Trả nợ cho'}{' '}
                <span className="text-[var(--brand)]">{payingDebt.personName}</span>
              </h2>
              <button
                type="button"
                onClick={() => setPayingDebt(null)}
                aria-label="Đóng"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--soft)] text-[var(--muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1 text-xs text-[var(--muted)]">
              Số tiền còn lại:{' '}
              <strong className="text-[var(--ink)] tabular-nums">
                {formatCurrency(Math.max(0, payingDebt.amount - payingDebt.paidAmount))}
              </strong>
            </p>

            <form onSubmit={handleSubmitPayment} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[var(--muted)]">
                  Số tiền thanh toán (VND)
                </label>
                <div className="mt-1.5">
                  <CurrencyInput
                    required
                    value={payAmount}
                    onValueChange={setPayAmount}
                    showQuickThousand
                    placeholder="Nhập số tiền..."
                    className="w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] px-4 py-2.5 text-base font-semibold text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)]">
                  {payingDebt.type === 'lend' ? 'Ví nhận tiền' : 'Ví chi trả'}
                </label>
                <select
                  value={payWalletId}
                  onChange={(e) => setPayWalletId(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-[18px] border border-[var(--line-2)] bg-[var(--soft)] px-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id} className="bg-[var(--card-solid)]">
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-[14px] border border-[var(--line)] bg-[var(--soft)] px-3 py-2 text-xs text-[var(--ink-2)]">
                <input
                  type="checkbox"
                  checked={syncWallet}
                  onChange={(e) => setSyncWallet(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand)]"
                />
                <span>
                  Tự động tạo giao dịch để cập nhật số dư ví
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPayingDebt(null)}
                  className="rounded-full border border-[var(--line-2)] px-4 py-2 text-xs font-medium text-[var(--ink-2)]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[var(--brand)] px-5 py-2 text-xs font-semibold text-white"
                >
                  Xác nhận
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
