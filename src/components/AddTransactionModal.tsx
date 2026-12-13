import { ArrowRight, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { getDefaultWalletId } from '../data/mockData'
import type {
  CategoryId,
  CategoryMeta,
  Transaction,
  TransactionType,
  Wallet,
} from '../types/transaction'
import { CategoryIcon } from './CategoryIcon'
import { CurrencyInput } from './CurrencyInput'

interface AddTransactionModalProps {
  isOpen: boolean
  categories: CategoryMeta[]
  wallets: Wallet[]
  editingTransaction?: Transaction | null
  initialDraft?: Omit<Transaction, 'id'> | null
  initialType?: TransactionType
  initialWalletId?: string
  defaultDate?: string
  onClose: () => void
  onSave: (transaction: Omit<Transaction, 'id'>, editingId?: string) => void
}

export function AddTransactionModal({
  isOpen,
  categories,
  wallets,
  editingTransaction,
  initialDraft,
  initialType,
  initialWalletId,
  defaultDate,
  onClose,
  onSave,
}: AddTransactionModalProps) {
  const seed = editingTransaction ?? initialDraft ?? null
  const defaultWalletId = seed?.walletId ?? initialWalletId ?? getDefaultWalletId(wallets)
  const fallbackDestWalletId =
    wallets.find((w) => w.id !== defaultWalletId)?.id ?? defaultWalletId
  const firstExpense = categories.find((c) => c.type === 'expense')

  const [type, setType] = useState<TransactionType>(
    () => seed?.type ?? initialType ?? 'expense',
  )
  const [title, setTitle] = useState(() => seed?.title ?? '')
  const [amount, setAmount] = useState(() =>
    seed && seed.amount > 0 ? String(seed.amount) : '',
  )
  const [category, setCategory] = useState<CategoryId>(
    () => seed?.category ?? firstExpense?.id ?? 'other',
  )
  const [walletId, setWalletId] = useState<string>(
    () => seed?.walletId ?? defaultWalletId,
  )
  const [toWalletId, setToWalletId] = useState<string>(
    () => seed?.toWalletId ?? fallbackDestWalletId,
  )
  const [date, setDate] = useState(
    () =>
      seed?.date ??
      defaultDate ??
      new Date().toISOString().slice(0, 10),
  )
  const [note, setNote] = useState(() => seed?.note ?? '')
  const [validationError, setValidationError] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const previousActive = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const firstInput = dialogRef.current?.querySelector<HTMLInputElement>('input')
    firstInput?.focus()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previousActive?.focus()
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const isEditing = Boolean(editingTransaction)
  const isTransfer = type === 'transfer'
  const availableCategories = categories.filter((c) => c.type === type)

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType)
    setValidationError(null)
    if (nextType === 'transfer') {
      if (toWalletId === walletId) {
        const other = wallets.find((w) => w.id !== walletId)
        if (other) setToWalletId(other.id)
      }
      return
    }
    const firstCat = categories.find((c) => c.type === nextType)
    if (firstCat) setCategory(firstCat.id)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setValidationError(null)
    const parsedAmount = Number(amount)
    if (!parsedAmount || parsedAmount <= 0) {
      setValidationError('Vui lòng nhập số tiền lớn hơn 0.')
      return
    }

    if (isTransfer) {
      if (wallets.length < 2) {
        setValidationError('Cần ít nhất 2 ví để thực hiện chuyển tiền.')
        return
      }
      if (walletId === toWalletId) {
        setValidationError('Ví nguồn và ví nhận phải khác nhau.')
        return
      }
      const fromName = wallets.find((w) => w.id === walletId)?.name ?? 'Ví nguồn'
      const toName = wallets.find((w) => w.id === toWalletId)?.name ?? 'Ví nhận'
      onSave(
        {
          title: title.trim() || `Chuyển tiền: ${fromName} → ${toName}`,
          amount: parsedAmount,
          type: 'transfer',
          category: 'transfer',
          walletId,
          toWalletId,
          date,
          note: note.trim() || undefined,
        },
        editingTransaction?.id,
      )
      onClose()
      return
    }

    if (!title.trim()) {
      setValidationError('Vui lòng nhập tiêu đề giao dịch.')
      return
    }

    onSave(
      {
        title: title.trim(),
        amount: parsedAmount,
        type,
        category,
        walletId,
        date,
        note: note.trim() || undefined,
      },
      editingTransaction?.id,
    )

    onClose()
  }

  return (
    <div
      className="claret-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="claret-modal claret-modal-enter max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-[30px] p-6"
      >
        <div className="flex items-center justify-between">
          <h2
            id="transaction-modal-title"
            className="text-[22px] font-medium tracking-[-0.4px] text-[var(--ink)]"
          >
            {isEditing ? 'Chỉnh sửa' : isTransfer ? 'Chuyển' : 'Thêm'}{' '}
            <em className="font-serif-accent text-[1.1em] text-[var(--brand)]">
              {isTransfer ? 'giữa ví' : 'giao dịch'}
            </em>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--soft)] text-[var(--muted)] transition hover:bg-[var(--soft-2)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-3 gap-1 rounded-full border border-[var(--line)] bg-[var(--soft)] p-1">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`rounded-full py-2 text-xs font-semibold transition sm:text-sm ${
                type === 'expense'
                  ? 'bg-[var(--brand)] text-white shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Chi tiêu
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`rounded-full py-2 text-xs font-semibold transition sm:text-sm ${
                type === 'income'
                  ? 'bg-[var(--green)] text-white shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Thu nhập
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('transfer')}
              className={`rounded-full py-2 text-xs font-semibold transition sm:text-sm ${
                type === 'transfer'
                  ? 'bg-[var(--blue)] text-white shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Chuyển ví
            </button>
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
                placeholder="Ví dụ: 150,000"
                className="w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] px-4 py-2.5 text-base font-semibold text-[var(--ink)] tabular-nums placeholder:font-normal placeholder:text-[var(--faint)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>
          </div>

          {/* Wallet Selection */}
          {isTransfer ? (
            <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[1fr_auto_1fr]">
              <div>
                <label className="block text-xs font-medium text-[var(--muted)]">
                  Từ ví (nguồn)
                </label>
                <select
                  value={walletId}
                  onChange={(e) => setWalletId(e.target.value)}
                  aria-label="Ví nguồn"
                  className="mt-1.5 h-10 w-full rounded-[18px] border border-[var(--line-2)] bg-[var(--soft)] px-3 text-xs font-medium text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id} className="bg-[var(--card-solid)]">
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="hidden h-10 items-center justify-center text-[var(--muted)] sm:flex">
                <ArrowRight className="h-4 w-4" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)]">
                  Đến ví (nhận)
                </label>
                <select
                  value={toWalletId}
                  onChange={(e) => setToWalletId(e.target.value)}
                  aria-label="Ví nhận"
                  className="mt-1.5 h-10 w-full rounded-[18px] border border-[var(--line-2)] bg-[var(--soft)] px-3 text-xs font-medium text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id} className="bg-[var(--card-solid)]">
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-[var(--muted)]">
                Ví / Tài khoản nguồn
              </label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                aria-label="Chọn ví"
                className="mt-1.5 h-10 w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id} className="bg-[var(--card-solid)]">
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--muted)]">
              {isTransfer ? 'Mô tả (tùy chọn — để trống sẽ tự đặt)' : 'Tiêu đề'}
            </label>
            <input
              type="text"
              required={!isTransfer}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isTransfer
                  ? 'Ví dụ: Nạp tiền vào MoMo...'
                  : 'Ví dụ: Ăn trưa, Tiền điện...'
              }
              className="mt-1.5 w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--faint)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>

          {!isTransfer && (
            <div>
              <label className="block text-xs font-medium text-[var(--muted)]">
                Danh mục
              </label>
              <div className="mt-1.5 grid max-h-36 grid-cols-3 gap-2 overflow-y-auto pr-1">
                {availableCategories.map((cat) => {
                  const selected = category === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`flex flex-col items-center gap-1.5 rounded-[18px] border p-2.5 text-xs font-medium transition ${
                        selected
                          ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                          : 'border-[var(--line)] bg-[var(--soft)] text-[var(--ink-2)] hover:border-[var(--line-2)] hover:bg-[var(--soft-2)]'
                      }`}
                    >
                      <CategoryIcon icon={cat.icon} className="h-4 w-4" />
                      <span className="max-w-full truncate">{cat.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--muted)]">
                Ngày giao dịch
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted)]">
                Ghi chú (tùy chọn)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Thêm mô tả ngắn..."
                className="mt-1.5 w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--faint)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>
          </div>

          {validationError && (
            <p className="rounded-[14px] bg-[var(--red-bg)] px-3.5 py-2 text-xs font-medium text-[var(--red)]">
              {validationError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[var(--line-2)] px-4 py-2.5 text-sm font-medium text-[var(--ink-2)] transition hover:bg-[var(--soft)]"
            >
              Hủy
            </button>
            <button
              type="submit"
              className={`rounded-full px-5 py-2.5 text-sm font-medium text-white shadow-md transition hover:brightness-110 ${
                isTransfer
                  ? 'bg-[var(--blue)] shadow-[var(--blue)]/25'
                  : 'bg-[var(--brand)] shadow-[var(--brand)]/25'
              }`}
            >
              {isEditing
                ? 'Cập nhật'
                : isTransfer
                  ? 'Xác nhận chuyển ví'
                  : 'Lưu giao dịch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
