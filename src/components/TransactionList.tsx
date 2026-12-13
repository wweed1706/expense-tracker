import {
  ArrowLeftRight,
  Pencil,
  Search,
  SlidersHorizontal,
  Trash2,
  Wallet as WalletIcon,
} from 'lucide-react'
import { getCategoryMeta } from '../data/mockData'
import type {
  CategoryId,
  CategoryMeta,
  Transaction,
  TransactionType,
  Wallet,
} from '../types/transaction'
import { formatCurrency, formatShortDate } from '../utils/format'
import { CategoryIcon } from './CategoryIcon'

interface TransactionListProps {
  transactions: Transaction[]
  categories: CategoryMeta[]
  categoryMap: Record<CategoryId, CategoryMeta>
  wallets: Wallet[]
  walletMap: Record<string, Wallet>
  title?: string
  accentWord?: string
  compact?: boolean
  filterType: 'all' | TransactionType
  onFilterTypeChange: (type: 'all' | TransactionType) => void
  selectedCategory: 'all' | CategoryId
  onCategoryChange: (category: 'all' | CategoryId) => void
  selectedWallet: 'all' | string
  onWalletChange: (walletId: 'all' | string) => void
  searchQuery: string
  onSearchChange: (query: string) => void
  onEditTransaction: (tx: Transaction) => void
  onDeleteTransaction: (id: string) => void
}

const FILTER_TABS: { value: 'all' | TransactionType; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'expense', label: 'Chi tiêu' },
  { value: 'income', label: 'Thu nhập' },
  { value: 'transfer', label: 'Chuyển ví' },
]

export function TransactionList({
  transactions,
  categories,
  categoryMap,
  wallets,
  walletMap,
  title = 'Giao dịch',
  accentWord = 'gần đây',
  compact = false,
  filterType,
  onFilterTypeChange,
  selectedCategory,
  onCategoryChange,
  selectedWallet,
  onWalletChange,
  searchQuery,
  onSearchChange,
  onEditTransaction,
  onDeleteTransaction,
}: TransactionListProps) {
  return (
    <section className="claret-card rounded-[26px] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
            {title}{' '}
            <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
              {accentWord}
            </em>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Hiển thị {transactions.length} giao dịch
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-full border border-[var(--line)] bg-[var(--soft)] p-1">
          {FILTER_TABS.map((tab) => {
            const active = filterType === tab.value
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => onFilterTypeChange(tab.value)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[var(--solid)] text-[var(--on-solid)] shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm theo tiêu đề hoặc ghi chú..."
            className="h-9 w-full rounded-full border border-[var(--line)] bg-[var(--soft)] pl-10 pr-4 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:bg-[var(--soft-3)] focus:outline-none sm:text-sm"
          />
        </div>

        <div className="relative sm:w-40">
          <WalletIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <select
            value={selectedWallet}
            onChange={(e) => onWalletChange(e.target.value)}
            aria-label="Lọc theo ví"
            className="h-9 w-full appearance-none rounded-full border border-[var(--line)] bg-[var(--soft)] pl-9 pr-7 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:bg-[var(--soft-3)] focus:outline-none sm:text-sm"
          >
            <option value="all" className="bg-[var(--card-solid)] text-[var(--ink)]">
              Tất cả ví
            </option>
            {wallets.map((w) => (
              <option
                key={w.id}
                value={w.id}
                className="bg-[var(--card-solid)] text-[var(--ink)]"
              >
                {w.name}
              </option>
            ))}
          </select>
        </div>

        <div className="relative sm:w-44">
          <SlidersHorizontal className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <select
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Lọc theo danh mục"
            className="h-9 w-full appearance-none rounded-full border border-[var(--line)] bg-[var(--soft)] pl-9 pr-7 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:bg-[var(--soft-3)] focus:outline-none sm:text-sm"
          >
            <option value="all" className="bg-[var(--card-solid)] text-[var(--ink)]">
              Tất cả danh mục
            </option>
            {categories.map((cat) => (
              <option
                key={cat.id}
                value={cat.id}
                className="bg-[var(--card-solid)] text-[var(--ink)]"
              >
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-[var(--ink)]">
            Không tìm thấy giao dịch nào
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Thử đổi bộ lọc hoặc bấm &ldquo;Thêm giao dịch&rdquo; để tạo mới.
          </p>
        </div>
      ) : (
        <ul
          className={`claret-scroll mt-3 space-y-1 overflow-y-auto pr-1.5 ${
            compact ? 'max-h-[210px]' : 'max-h-[calc(100dvh-16.5rem)]'
          }`}
        >
          {transactions.map((tx) => {
            const isTransfer = tx.type === 'transfer'
            const isIncome = tx.type === 'income'
            const meta = getCategoryMeta(categoryMap, tx.category)
            const sourceWallet = tx.walletId ? walletMap[tx.walletId] : undefined
            const destWallet = tx.toWalletId ? walletMap[tx.toWalletId] : undefined

            return (
              <li
                key={tx.id}
                className="group flex items-center justify-between gap-3 rounded-[16px] px-3 py-2 transition hover:bg-[var(--soft-2)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {isTransfer ? (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--blue-bg)] text-[var(--blue)]">
                      <ArrowLeftRight className="h-4 w-4" />
                    </div>
                  ) : (
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: `${meta.color}22`,
                        color: meta.color,
                      }}
                    >
                      <CategoryIcon icon={meta.icon} className="h-4 w-4" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--ink)]">
                      {tx.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted)]">
                      {isTransfer ? (
                        <span className="rounded-full bg-[var(--blue-bg)] px-2 py-0.5 font-medium text-[var(--blue)]">
                          {sourceWallet?.name ?? 'Ví nguồn'} →{' '}
                          {destWallet?.name ?? 'Ví nhận'}
                        </span>
                      ) : (
                        <>
                          <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 font-medium text-[var(--ink-2)]">
                            {meta.label}
                          </span>
                          {sourceWallet && (
                            <span className="rounded-full border border-[var(--line)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                              {sourceWallet.name}
                            </span>
                          )}
                        </>
                      )}
                      <span className="tabular-nums">{formatShortDate(tx.date)}</span>
                      {tx.note && (
                        <span className="hidden truncate text-[var(--faint)] sm:inline">
                          • {tx.note}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  <span
                    className={`mr-1 text-sm font-semibold tabular-nums sm:text-[15px] ${
                      isTransfer
                        ? 'text-[var(--blue)]'
                        : isIncome
                          ? 'text-[var(--green)]'
                          : 'text-[var(--ink)]'
                    }`}
                  >
                    {isTransfer ? '⇄ ' : isIncome ? '+' : '-'}
                    {formatCurrency(tx.amount)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    aria-label={`Sửa ${tx.title}`}
                    title="Chỉnh sửa"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] opacity-100 transition hover:bg-[var(--soft-3)] hover:text-[var(--ink)] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[var(--brand)] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteTransaction(tx.id)}
                    aria-label={`Xóa ${tx.title}`}
                    title="Xóa"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] opacity-100 transition hover:bg-[var(--red-bg)] hover:text-[var(--red)] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[var(--brand)] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
