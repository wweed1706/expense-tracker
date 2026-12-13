import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type {
  CategoryId,
  CategoryMeta,
  Transaction,
  TransactionType,
} from '../types/transaction'
import { CategoryIcon } from './CategoryIcon'
import { CurrencyInput } from './CurrencyInput'

interface AddTransactionModalProps {
  isOpen: boolean
  categories: CategoryMeta[]
  editingTransaction?: Transaction | null
  defaultDate?: string
  onClose: () => void
  onSave: (transaction: Omit<Transaction, 'id'>, editingId?: string) => void
}

export function AddTransactionModal({
  isOpen,
  categories,
  editingTransaction,
  defaultDate,
  onClose,
  onSave,
}: AddTransactionModalProps) {
  const firstExpense = categories.find((c) => c.type === 'expense')
  const [type, setType] = useState<TransactionType>(
    () => editingTransaction?.type ?? 'expense',
  )
  const [title, setTitle] = useState(() => editingTransaction?.title ?? '')
  const [amount, setAmount] = useState(() =>
    editingTransaction ? String(editingTransaction.amount) : '',
  )
  const [category, setCategory] = useState<CategoryId>(
    () => editingTransaction?.category ?? firstExpense?.id ?? 'other',
  )
  const [date, setDate] = useState(
    () =>
      editingTransaction?.date ??
      defaultDate ??
      new Date().toISOString().slice(0, 10),
  )
  const [note, setNote] = useState(() => editingTransaction?.note ?? '')
  const dialogRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const previousActive = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // Focus the first text/number input inside the modal for fast keyboard entry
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
  const availableCategories = categories.filter((c) => c.type === type)

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType)
    const firstCat = categories.find((c) => c.type === nextType)
    if (firstCat) setCategory(firstCat.id)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsedAmount = Number(amount)
    if (!title.trim() || !parsedAmount || parsedAmount <= 0) return

    onSave(
      {
        title: title.trim(),
        amount: parsedAmount,
        type,
        category,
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
        className="claret-modal claret-modal-enter w-full max-w-md rounded-[30px] p-6"
      >
        <div className="flex items-center justify-between">
          <h2
            id="transaction-modal-title"
            className="text-[22px] font-medium tracking-[-0.4px] text-[var(--ink)]"
          >
            {isEditing ? 'Chỉnh sửa' : 'Thêm'}{' '}
            <em className="font-serif-accent text-[1.1em] text-[var(--brand)]">
              giao dịch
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
          <div className="grid grid-cols-2 gap-1.5 rounded-full border border-[var(--line)] bg-[var(--soft)] p-1">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`rounded-full py-2 text-sm font-medium transition ${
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
              className={`rounded-full py-2 text-sm font-medium transition ${
                type === 'income'
                  ? 'bg-[var(--green)] text-white shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Thu nhập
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

          <div>
            <label className="block text-xs font-medium text-[var(--muted)]">
              Tiêu đề
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Ăn trưa, Tiền điện..."
              className="mt-1.5 w-full rounded-[20px] border border-[var(--line-2)] bg-[var(--soft)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--faint)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)]">
              Danh mục
            </label>
            <div className="mt-1.5 grid max-h-40 grid-cols-3 gap-2 overflow-y-auto pr-1">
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
              className="rounded-full bg-[var(--brand)] px-5 py-2.5 text-sm font-medium text-white shadow-md shadow-[var(--brand)]/25 transition hover:brightness-110"
            >
              {isEditing ? 'Cập nhật' : 'Lưu giao dịch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
