import {
  AlertTriangle,
  CalendarClock,
  Check,
  Download,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react'
import { useRef, useState } from 'react'
import {
  COLOR_PRESETS,
  getCategoryMeta,
  ICON_OPTIONS,
} from '../data/mockData'
import type {
  CategoryId,
  CategoryMeta,
  CategoryTransactionType,
  IconName,
  RecurringItem,
} from '../types/transaction'
import { formatCurrency } from '../utils/format'
import { CategoryIcon } from './CategoryIcon'
import { CloudSyncCard } from './CloudSyncCard'
import { CurrencyInput } from './CurrencyInput'
import type { User } from '@supabase/supabase-js'
import type { CloudSyncStatus } from '../hooks/useSupabaseFinance'

interface SettingsViewProps {
  monthLabel: string
  categories: CategoryMeta[]
  categoryMap: Record<CategoryId, CategoryMeta>
  recurringItems: RecurringItem[]
  transactionCount: number
  lifeSchemaReady?: boolean
  onAddCategory: (category: Omit<CategoryMeta, 'id' | 'isCustom'>) => void
  onDeleteCategory: (id: CategoryId) => void
  onAddRecurring: (item: Omit<RecurringItem, 'id'>) => void
  onToggleRecurring: (id: string) => void
  onDeleteRecurring: (id: string) => void
  onApplyRecurringToMonth: () => void
  onExportCsv: () => void
  onExportJson: () => void
  onImportJson: (rawText: string) => void
  onResetSampleData: () => void
  onClearAllData: () => void
  cloudSync: {
    user: User
    status: CloudSyncStatus
    lastSyncedAt: string | null
    errorMessage: string | null
    updateDisplayName: (fullName: string) => Promise<{ error: string | null }>
    signOut: () => Promise<void>
    saveNow: () => Promise<boolean>
    reloadFromCloud: () => Promise<void>
  }
  pwa: {
    canInstall: boolean
    isInstalled: boolean
    onInstall: () => void
  }
}

export function SettingsView({
  monthLabel,
  categories,
  categoryMap,
  recurringItems,
  transactionCount,
  lifeSchemaReady = true,
  onAddCategory,
  onDeleteCategory,
  onAddRecurring,
  onToggleRecurring,
  onDeleteRecurring,
  onApplyRecurringToMonth,
  onExportCsv,
  onExportJson,
  onImportJson,
  onResetSampleData,
  onClearAllData,
  cloudSync,
  pwa,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  // Recurring form state
  const [recTitle, setRecTitle] = useState('')
  const [recAmount, setRecAmount] = useState('')
  const [recType, setRecType] = useState<CategoryTransactionType>('expense')
  const [recCategory, setRecCategory] = useState<CategoryId>('housing')
  const [recDay, setRecDay] = useState('1')

  // Custom category form state
  const [catLabel, setCatLabel] = useState('')
  const [catType, setCatType] = useState<CategoryTransactionType>('expense')
  const [catColor, setCatColor] = useState(COLOR_PRESETS[0])
  const [catIcon, setCatIcon] = useState<IconName>('coffee')

  const activeRecurringCount = recurringItems.filter((r) => r.active).length
  const recurringCategories = categories.filter((c) => c.type === recType)

  const handleRecTypeChange = (nextType: CategoryTransactionType) => {
    setRecType(nextType)
    const first = categories.find((c) => c.type === nextType)
    if (first) setRecCategory(first.id)
  }

  const handleSubmitRecurring = (e: React.FormEvent) => {
    e.preventDefault()
    const parsedAmount = Number(recAmount)
    const parsedDay = Math.min(28, Math.max(1, Number(recDay) || 1))
    if (!recTitle.trim() || !parsedAmount || parsedAmount <= 0) return

    onAddRecurring({
      title: recTitle.trim(),
      amount: parsedAmount,
      type: recType,
      category: recCategory,
      dayOfMonth: parsedDay,
      active: true,
    })

    setRecTitle('')
    setRecAmount('')
    setRecDay('1')
  }

  const handleSubmitCategory = (e: React.FormEvent) => {
    e.preventDefault()
    if (!catLabel.trim()) return

    onAddCategory({
      label: catLabel.trim(),
      type: catType,
      color: catColor,
      icon: catIcon,
    })

    setCatLabel('')
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="space-y-4">
      {!lifeSchemaReady && (
        <div className="rounded-[22px] border border-[var(--amber)]/40 bg-[var(--amber-bg)] px-4 py-3 text-xs text-[var(--ink)]">
          <p className="font-semibold text-[var(--amber)]">
            Chế độ lưu đệm cục bộ đang bật cho các phân hệ Life OS mới
          </p>
          <p className="mt-0.5 text-[var(--ink-2)]">
            Dữ liệu Thói quen, Sức khỏe, Công việc, Học tập và Nhật ký vẫn được lưu an toàn trên thiết bị này. Để kích hoạt đồng bộ đa thiết bị Supabase Realtime, hãy chạy file{' '}
            <code className="rounded bg-[var(--soft-2)] px-1.5 py-0.5 font-semibold">
              supabase/schema_v5_life_os.sql
            </code>{' '}
            trong Supabase SQL Editor.
          </p>
        </div>
      )}

      <CloudSyncCard
        user={cloudSync.user}
        status={cloudSync.status}
        lastSyncedAt={cloudSync.lastSyncedAt}
        errorMessage={cloudSync.errorMessage}
        canInstallPwa={pwa.canInstall}
        isPwaInstalled={pwa.isInstalled}
        onInstallPwa={pwa.onInstall}
        onUpdateDisplayName={cloudSync.updateDisplayName}
        onSignOut={cloudSync.signOut}
        onSaveNow={cloudSync.saveNow}
        onReloadFromCloud={cloudSync.reloadFromCloud}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Recurring Transactions Card */}
        <section className="claret-card rounded-[26px] p-4 sm:p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
                Giao dịch{' '}
                <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                  định kỳ
                </em>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Các khoản thu chi cố định lặp lại hàng tháng
              </p>
            </div>

            <button
              type="button"
              onClick={onApplyRecurringToMonth}
              disabled={activeRecurringCount === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--brand)] px-4 text-xs font-medium text-white shadow-sm shadow-[var(--brand)]/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Áp dụng cho {monthLabel}</span>
            </button>
          </div>

          <ul className="claret-scroll mt-4 max-h-[215px] space-y-2 overflow-y-auto pr-1">
            {recurringItems.length === 0 ? (
              <li className="rounded-[18px] bg-[var(--soft)] px-4 py-6 text-center text-xs text-[var(--muted)]">
                Chưa có giao dịch định kỳ nào.
              </li>
            ) : (
              recurringItems.map((item) => {
                const meta = getCategoryMeta(categoryMap, item.category)
                const isIncome = item.type === 'income'
                return (
                  <li
                    key={item.id}
                    className={`flex items-center justify-between gap-3 rounded-[18px] border border-[var(--line)] px-3.5 py-2.5 transition ${
                      item.active ? 'bg-[var(--soft)]' : 'bg-transparent opacity-60'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleRecurring(item.id)}
                        aria-label={item.active ? 'Tạm tắt' : 'Kích hoạt'}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                          item.active
                            ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                            : 'border-[var(--line-2)] bg-transparent text-transparent'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>

                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                        style={{
                          backgroundColor: `${meta.color}22`,
                          color: meta.color,
                        }}
                      >
                        <CategoryIcon icon={meta.icon} className="h-4 w-4" />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--ink)]">
                          {item.title}
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          Ngày {item.dayOfMonth} hàng tháng • {meta.label}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          isIncome ? 'text-[var(--green)]' : 'text-[var(--ink)]'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(item.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteRecurring(item.id)}
                        aria-label={`Xóa ${item.title}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--red-bg)] hover:text-[var(--red)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                )
              })
            )}
          </ul>

          {/* Quick Add Recurring Form */}
          <form
            onSubmit={handleSubmitRecurring}
            className="mt-4 grid grid-cols-1 gap-2 rounded-[20px] border border-[var(--line)] bg-[var(--soft)] p-3 sm:grid-cols-12"
          >
            <input
              type="text"
              required
              value={recTitle}
              onChange={(e) => setRecTitle(e.target.value)}
              placeholder="Tên khoản định kỳ (vd: Internet, Netflix...)"
              className="h-9 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none sm:col-span-4"
            />
            <div className="sm:col-span-2">
              <CurrencyInput
                required
                value={recAmount}
                onValueChange={setRecAmount}
                showSuffix={false}
                placeholder="Số tiền"
                className="h-9 w-full rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3.5 text-xs text-[var(--ink)] tabular-nums placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>
            <select
              value={recType}
              onChange={(e) => handleRecTypeChange(e.target.value as CategoryTransactionType)}
              aria-label="Loại giao dịch định kỳ"
              className="h-9 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none sm:col-span-2"
            >
              <option value="expense" className="bg-[var(--card-solid)]">
                Chi tiêu
              </option>
              <option value="income" className="bg-[var(--card-solid)]">
                Thu nhập
              </option>
            </select>
            <select
              value={recCategory}
              onChange={(e) => setRecCategory(e.target.value)}
              aria-label="Danh mục định kỳ"
              className="h-9 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none sm:col-span-2"
            >
              {recurringCategories.map((c) => (
                <option key={c.id} value={c.id} className="bg-[var(--card-solid)]">
                  {c.label}
                </option>
              ))}
            </select>
            <div className="flex gap-1.5 sm:col-span-2">
              <input
                type="number"
                min="1"
                max="28"
                value={recDay}
                onChange={(e) => setRecDay(e.target.value)}
                title="Ngày trong tháng (1-28)"
                aria-label="Ngày trong tháng"
                className="h-9 w-12 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-2 text-center text-xs text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Thêm khoản định kỳ"
                className="flex h-9 flex-1 items-center justify-center gap-1 rounded-full bg-[var(--solid)] px-3 text-xs font-medium text-[var(--on-solid)] transition hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm</span>
              </button>
            </div>
          </form>
        </section>

        {/* Backup & Data Management Card */}
        <section className="claret-card rounded-[26px] p-4 sm:p-5 xl:col-span-5">
          <div>
            <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
              Sao lưu &{' '}
              <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                dữ liệu
              </em>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Hiện đang lưu {transactionCount} giao dịch trực tiếp trên Supabase
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={onExportCsv}
              className="flex items-center gap-3 rounded-[18px] border border-[var(--line)] bg-[var(--soft)] p-3.5 text-left transition hover:bg-[var(--soft-2)]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--green-bg)] text-[var(--green)]">
                <FileSpreadsheet className="h-[18px] w-[18px]" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--ink)]">
                  Xuất file CSV
                </p>
                <p className="text-[11px] text-[var(--muted)]">
                  Mở bằng Excel / Sheets
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className="flex items-center gap-3 rounded-[18px] border border-[var(--line)] bg-[var(--soft)] p-3.5 text-left transition hover:bg-[var(--soft-2)]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                <Download className="h-[18px] w-[18px]" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--ink)]">
                  Sao lưu LifeFlow JSON v3
                </p>
                <p className="text-[11px] text-[var(--muted)]">
                  Tài chính + toàn bộ dữ liệu Life OS
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-3 rounded-[18px] border border-[var(--line)] bg-[var(--soft)] p-3.5 text-left transition hover:bg-[var(--soft-2)] sm:col-span-2"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--blue-bg)] text-[var(--blue)]">
                <Upload className="h-[18px] w-[18px]" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--ink)]">
                  Khôi phục từ file JSON
                </p>
                <p className="text-[11px] text-[var(--muted)]">
                  Nhập lại giao dịch, ngân sách, danh mục và khoản định kỳ
                </p>
              </div>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div className="mt-4 space-y-2 border-t border-[var(--line)] pt-4">
            <button
              type="button"
              onClick={onResetSampleData}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--line-2)] bg-[var(--soft)] px-4 py-2 text-xs font-medium text-[var(--ink-2)] transition hover:bg-[var(--soft-2)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Nạp bộ dữ liệu mẫu LifeFlow 360°</span>
            </button>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--red-bg)] px-4 py-2 text-xs font-semibold text-[var(--red)] transition hover:brightness-110"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Xóa dữ liệu mẫu để bắt đầu dùng thật</span>
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-[18px] bg-[var(--red-bg)] px-3.5 py-2.5 text-xs">
                <span className="font-medium text-[var(--red)]">
                  Xóa toàn bộ giao dịch hiện có?
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-full bg-[var(--soft-2)] px-3 py-1 font-medium text-[var(--ink)]"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData()
                      setConfirmClear(false)
                    }}
                    className="rounded-full bg-[var(--red)] px-3 py-1 font-semibold text-white"
                  >
                    Xác nhận xóa
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Custom Categories Manager */}
      <section className="claret-card rounded-[26px] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-medium tracking-[-0.3px] text-[var(--ink)]">
              Quản lý{' '}
              <em className="font-serif-accent text-[1.12em] text-[var(--brand)]">
                danh mục
              </em>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Thêm danh mục thu/chi tùy chỉnh với màu sắc và biểu tượng riêng
            </p>
          </div>
          <span className="rounded-full bg-[var(--soft)] px-3 py-1 text-xs font-medium text-[var(--muted)]">
            {categories.length} danh mục
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="claret-scroll grid max-h-[220px] grid-cols-2 content-start gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4 lg:col-span-7">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 rounded-[18px] border border-[var(--line)] bg-[var(--soft)] px-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: `${cat.color}22`,
                      color: cat.color,
                    }}
                  >
                    <CategoryIcon icon={cat.icon} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--ink)]">
                      {cat.label}
                    </p>
                    <p className="text-[10px] text-[var(--muted)]">
                      {cat.type === 'income' ? 'Thu nhập' : 'Chi tiêu'}
                    </p>
                  </div>
                </div>

                {cat.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteCategory(cat.id)}
                    aria-label={`Xóa danh mục ${cat.label}`}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--red-bg)] hover:text-[var(--red)]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Add Custom Category Form */}
          <form
            onSubmit={handleSubmitCategory}
            className="space-y-3 rounded-[22px] border border-[var(--line)] bg-[var(--soft)] p-4 lg:col-span-5"
          >
            <p className="text-xs font-semibold text-[var(--ink)]">
              Tạo danh mục mới
            </p>

            <div className="flex gap-2">
              <input
                type="text"
                required
                value={catLabel}
                onChange={(e) => setCatLabel(e.target.value)}
                placeholder="Tên danh mục (vd: Cà phê, Học phí...)"
                className="h-9 flex-1 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--brand)] focus:outline-none"
              />
              <select
                value={catType}
                onChange={(e) => setCatType(e.target.value as CategoryTransactionType)}
                aria-label="Loại danh mục"
                className="h-9 rounded-full border border-[var(--line)] bg-[var(--soft-2)] px-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              >
                <option value="expense" className="bg-[var(--card-solid)]">
                  Chi tiêu
                </option>
                <option value="income" className="bg-[var(--card-solid)]">
                  Thu nhập
                </option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-[var(--muted)]">Màu:</span>
              {COLOR_PRESETS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setCatColor(color)}
                  aria-label={`Chọn màu ${color}`}
                  className={`h-6 w-6 rounded-full transition ${
                    catColor === color
                      ? 'scale-110 ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--card-solid)]'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {ICON_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCatIcon(opt.id)}
                  title={opt.label}
                  aria-label={opt.label}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                    catIcon === opt.id
                      ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                      : 'border-[var(--line)] bg-[var(--soft-2)] text-[var(--ink-2)] hover:bg-[var(--soft-3)]'
                  }`}
                >
                  <CategoryIcon icon={opt.id} className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--brand)] px-4 text-xs font-medium text-white shadow-sm shadow-[var(--brand)]/25 transition hover:brightness-110"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Thêm danh mục</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  )
}
