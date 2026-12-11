import { RotateCcw, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AddTransactionModal } from './components/AddTransactionModal'
import { AnalyticsView } from './components/AnalyticsView'
import { BudgetGrid } from './components/BudgetGrid'
import { CashflowChart } from './components/CashflowChart'
import { CategoryBreakdown } from './components/CategoryBreakdown'
import { SettingsView } from './components/SettingsView'
import { Sidebar, type DashboardTab } from './components/Sidebar'
import { SpendingDonutCard } from './components/SpendingDonutCard'
import { SummaryCards, type PeriodComparison } from './components/SummaryCards'
import { Topbar } from './components/Topbar'
import { TransactionList } from './components/TransactionList'
import {
  buildCategoryMap,
  createInitialTransactions,
  DEFAULT_CATEGORIES,
  DEFAULT_CATEGORY_BUDGETS,
  DEFAULT_MONTHLY_BUDGET,
  DEFAULT_RECURRING_ITEMS,
  DEFAULT_SAVINGS_GOALS,
  type MonthlyCashflowPoint,
} from './data/mockData'
import { useCloudSync } from './hooks/useCloudSync'
import { useLocalStorage } from './hooks/useLocalStorage'
import { usePwaInstall } from './hooks/usePwaInstall'
import { useTheme } from './hooks/useTheme'
import type {
  CategoryId,
  CategoryMeta,
  RecurringItem,
  SavingsGoal,
  Transaction,
  TransactionType,
} from './types/transaction'
import {
  exportAppBackupToJson,
  exportTransactionsToCsv,
  parseBackupJson,
} from './utils/backup'
import {
  buildSixMonthCashflow,
  calcPctDelta,
  getMonthKey,
  summarizeTransactions,
} from './utils/finance'

interface ToastState {
  message: string
  undoTransaction?: Transaction
}

function App() {
  const { theme, toggleTheme } = useTheme()
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const [transactions, setTransactions] = useLocalStorage<Transaction[]>(
    'expense-tracker-transactions-v1',
    createInitialTransactions,
  )
  const [monthlyBudget, setMonthlyBudget] = useLocalStorage<number>(
    'expense-tracker-monthly-budget-v1',
    DEFAULT_MONTHLY_BUDGET,
  )
  const [categoryBudgets, setCategoryBudgets] = useLocalStorage<
    Record<string, number>
  >('expense-tracker-category-budgets-v1', DEFAULT_CATEGORY_BUDGETS)
  const [categories, setCategories] = useLocalStorage<CategoryMeta[]>(
    'expense-tracker-categories-v1',
    DEFAULT_CATEGORIES,
  )
  const [recurringItems, setRecurringItems] = useLocalStorage<RecurringItem[]>(
    'expense-tracker-recurring-v1',
    DEFAULT_RECURRING_ITEMS,
  )
  const [savingsGoals, setSavingsGoals] = useLocalStorage<SavingsGoal[]>(
    'expense-tracker-savings-goals-v1',
    DEFAULT_SAVINGS_GOALS,
  )

  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all')
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const showToast = (nextToast: ToastState, durationMs = 4500) => {
    setToast(nextToast)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
    }, durationMs)
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  // Keyboard shortcuts: N = add transaction, 1-5 = switch dashboard tabs
  useEffect(() => {
    const tabMap: Record<string, DashboardTab> = {
      '1': 'overview',
      '2': 'transactions',
      '3': 'budgets',
      '4': 'analytics',
      '5': 'settings',
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      if (e.key.toLowerCase() === 'n' && !isModalOpen) {
        e.preventDefault()
        setEditingTransaction(null)
        setIsModalOpen(true)
        return
      }

      const nextTab = tabMap[e.key]
      if (nextTab && !isModalOpen) {
        e.preventDefault()
        setActiveTab(nextTab)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isModalOpen])

  const categoryMap = useMemo(() => buildCategoryMap(categories), [categories])
  const monthKey = getMonthKey(selectedDate)
  const prevMonthKey = getMonthKey(
    new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1),
  )
  const monthLabel = `Tháng ${selectedDate.getMonth() + 1}, ${selectedDate.getFullYear()}`

  const handlePrevMonth = () => {
    setSelectedDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
  }

  const handleNextMonth = () => {
    setSelectedDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
  }

  const monthlyTransactions = useMemo(
    () =>
      transactions
        .filter((tx) => tx.date.startsWith(monthKey))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, monthKey],
  )

  const filteredTransactions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return monthlyTransactions.filter((tx) => {
      if (filterType !== 'all' && tx.type !== filterType) return false
      if (selectedCategory !== 'all' && tx.category !== selectedCategory) return false
      if (query) {
        const matchTitle = tx.title.toLowerCase().includes(query)
        const matchNote = tx.note?.toLowerCase().includes(query) ?? false
        if (!matchTitle && !matchNote) return false
      }
      return true
    })
  }, [monthlyTransactions, filterType, selectedCategory, searchQuery])

  const summary = useMemo(
    () => summarizeTransactions(monthlyTransactions),
    [monthlyTransactions],
  )

  const momComparison = useMemo<PeriodComparison>(() => {
    let prevIncome = 0
    let prevExpense = 0

    for (const tx of transactions) {
      if (!tx.date.startsWith(prevMonthKey)) continue
      if (tx.type === 'income') prevIncome += tx.amount
      else prevExpense += tx.amount
    }

    const prevBalance = prevIncome - prevExpense
    const prevSavingsRate =
      prevIncome > 0
        ? Math.max(0, Math.round(((prevIncome - prevExpense) / prevIncome) * 100))
        : 0

    return {
      balanceDeltaPct: calcPctDelta(summary.balance, prevBalance),
      incomeDeltaPct: calcPctDelta(summary.totalIncome, prevIncome),
      expenseDeltaPct: calcPctDelta(summary.totalExpense, prevExpense),
      savingsRateDeltaPts:
        prevIncome > 0 ? summary.savingsRate - prevSavingsRate : null,
      label: 'vs tháng trước',
    }
  }, [transactions, prevMonthKey, summary])

  const cashflowData = useMemo<MonthlyCashflowPoint[]>(
    () => buildSixMonthCashflow(transactions, selectedDate),
    [transactions, selectedDate],
  )

  const defaultModalDate = useMemo(() => {
    const now = new Date()
    if (getMonthKey(now) === monthKey) {
      return now.toISOString().slice(0, 10)
    }
    return `${monthKey}-01`
  }, [monthKey])

  const handleOpenAddModal = () => {
    setEditingTransaction(null)
    setIsModalOpen(true)
  }

  const handleOpenEditModal = (tx: Transaction) => {
    setEditingTransaction(tx)
    setIsModalOpen(true)
  }

  const handleSaveTransaction = (
    data: Omit<Transaction, 'id'>,
    editingId?: string,
  ) => {
    if (editingId) {
      setTransactions((prev) =>
        prev.map((tx) => (tx.id === editingId ? { ...data, id: editingId } : tx)),
      )
      showToast({ message: `Đã cập nhật "${data.title}"` })
      return
    }

    const created: Transaction = {
      ...data,
      id: `tx-${Date.now()}`,
    }
    setTransactions((prev) => [created, ...prev])
    showToast({ message: `Đã thêm "${data.title}"` })
  }

  const handleDeleteTransaction = (id: string) => {
    const target = transactions.find((tx) => tx.id === id)
    if (!target) return

    setTransactions((prev) => prev.filter((tx) => tx.id !== id))
    showToast(
      { message: `Đã xóa "${target.title}"`, undoTransaction: target },
      5500,
    )
  }

  const handleUndoDelete = () => {
    if (!toast?.undoTransaction) return
    const restored = toast.undoTransaction
    setTransactions((prev) => [restored, ...prev])
    setToast(null)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
  }

  const handleUpdateCategoryBudget = (categoryId: CategoryId, nextLimit: number) => {
    setCategoryBudgets((prev) => ({
      ...prev,
      [categoryId]: nextLimit,
    }))
  }

  // Phase 1: Custom Categories
  const handleAddCategory = (category: Omit<CategoryMeta, 'id' | 'isCustom'>) => {
    const created: CategoryMeta = {
      ...category,
      id: `cat-${Date.now()}`,
      isCustom: true,
    }
    setCategories((prev) => [...prev, created])
    showToast({ message: `Đã thêm danh mục "${created.label}"` })
  }

  const handleDeleteCategory = (id: CategoryId) => {
    const target = categories.find((c) => c.id === id)
    if (!target?.isCustom) return
    setCategories((prev) => prev.filter((c) => c.id !== id))
    setTransactions((prev) =>
      prev.map((tx) => (tx.category === id ? { ...tx, category: 'other' } : tx)),
    )
    if (selectedCategory === id) setSelectedCategory('all')
    showToast({ message: `Đã xóa danh mục "${target.label}"` })
  }

  // Phase 1: Recurring Transactions
  const handleAddRecurring = (item: Omit<RecurringItem, 'id'>) => {
    const created: RecurringItem = {
      ...item,
      id: `rec-${Date.now()}`,
    }
    setRecurringItems((prev) => [created, ...prev])
    showToast({ message: `Đã thêm khoản định kỳ "${created.title}"` })
  }

  const handleToggleRecurring = (id: string) => {
    setRecurringItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, active: !item.active } : item,
      ),
    )
  }

  const handleDeleteRecurring = (id: string) => {
    setRecurringItems((prev) => prev.filter((item) => item.id !== id))
  }

  const handleApplyRecurringToMonth = () => {
    const activeItems = recurringItems.filter((item) => item.active)
    if (activeItems.length === 0) return

    const toCreate: Transaction[] = []
    for (const item of activeItems) {
      const day = String(Math.min(28, Math.max(1, item.dayOfMonth))).padStart(2, '0')
      const dateStr = `${monthKey}-${day}`
      const alreadyExists = monthlyTransactions.some(
        (tx) =>
          tx.title.toLowerCase() === item.title.toLowerCase() &&
          tx.amount === item.amount &&
          tx.type === item.type,
      )
      if (!alreadyExists) {
        toCreate.push({
          id: `tx-rec-${item.id}-${monthKey}-${Date.now()}`,
          title: item.title,
          amount: item.amount,
          type: item.type,
          category: item.category,
          date: dateStr,
          note: item.note ?? 'Tạo từ giao dịch định kỳ',
        })
      }
    }

    if (toCreate.length === 0) {
      showToast({ message: `Tất cả khoản định kỳ đã có trong ${monthLabel}` })
      return
    }

    setTransactions((prev) => [...toCreate, ...prev])
    showToast({
      message: `Đã tạo ${toCreate.length} giao dịch định kỳ cho ${monthLabel}`,
    })
  }

  // Phase 2: Savings Goals
  const handleAddGoal = (goal: Omit<SavingsGoal, 'id'>) => {
    const created: SavingsGoal = {
      ...goal,
      id: `goal-${Date.now()}`,
    }
    setSavingsGoals((prev) => [created, ...prev])
    showToast({ message: `Đã tạo mục tiêu "${created.title}"` })
  }

  const handleContributeGoal = (id: string, amount: number) => {
    setSavingsGoals((prev) =>
      prev.map((goal) =>
        goal.id === id
          ? { ...goal, savedAmount: goal.savedAmount + amount }
          : goal,
      ),
    )
    const target = savingsGoals.find((g) => g.id === id)
    if (target) {
      showToast({ message: `Đã nạp thêm vào "${target.title}"` })
    }
  }

  const handleDeleteGoal = (id: string) => {
    const target = savingsGoals.find((g) => g.id === id)
    setSavingsGoals((prev) => prev.filter((g) => g.id !== id))
    if (target) {
      showToast({ message: `Đã xóa mục tiêu "${target.title}"` })
    }
  }

  // Phase 1: Backup & Data Management
  const handleExportCsv = () => {
    exportTransactionsToCsv(transactions, categoryMap)
    showToast({ message: 'Đã xuất file CSV (hỗ trợ Excel tiếng Việt)' })
  }

  const handleExportJson = () => {
    exportAppBackupToJson({
      transactions,
      monthlyBudget,
      categoryBudgets,
      categories,
      recurringItems,
      savingsGoals,
    })
    showToast({ message: 'Đã tải xuống file sao lưu JSON' })
  }

  const handleImportJson = (rawText: string) => {
    const parsed = parseBackupJson(rawText)
    if (!parsed) {
      showToast({ message: 'File JSON không hợp lệ, vui lòng kiểm tra lại' })
      return
    }
    setTransactions(parsed.transactions)
    setMonthlyBudget(parsed.monthlyBudget)
    if (Object.keys(parsed.categoryBudgets).length > 0) {
      setCategoryBudgets(parsed.categoryBudgets)
    }
    if (parsed.categories.length > 0) {
      setCategories(parsed.categories)
    }
    if (parsed.recurringItems.length > 0) {
      setRecurringItems(parsed.recurringItems)
    }
    if (parsed.savingsGoals) {
      setSavingsGoals(parsed.savingsGoals)
    }
    showToast({
      message: `Đã khôi phục ${parsed.transactions.length} giao dịch từ bản sao lưu`,
    })
  }

  const handleResetSampleData = () => {
    setTransactions(createInitialTransactions())
    setMonthlyBudget(DEFAULT_MONTHLY_BUDGET)
    setCategoryBudgets(DEFAULT_CATEGORY_BUDGETS)
    setCategories(DEFAULT_CATEGORIES)
    setRecurringItems(DEFAULT_RECURRING_ITEMS)
    setSavingsGoals(DEFAULT_SAVINGS_GOALS)
    showToast({ message: 'Đã khôi phục toàn bộ dữ liệu mẫu ban đầu' })
  }

  const handleClearAllData = () => {
    setTransactions([])
    showToast({ message: 'Đã xóa toàn bộ giao dịch — sẵn sàng bắt đầu dùng thật!' })
  }

  const cloudSync = useCloudSync({
    getSnapshot: () => ({
      transactions,
      monthlyBudget,
      categoryBudgets,
      categories,
      recurringItems,
      savingsGoals,
    }),
    onRestore: (data) => {
      setTransactions(data.transactions)
      setMonthlyBudget(data.monthlyBudget)
      if (Object.keys(data.categoryBudgets).length > 0) {
        setCategoryBudgets(data.categoryBudgets)
      }
      if (data.categories.length > 0) {
        setCategories(data.categories)
      }
      if (data.recurringItems.length > 0) {
        setRecurringItems(data.recurringItems)
      }
      if (data.savingsGoals) {
        setSavingsGoals(data.savingsGoals)
      }
    },
    onNotify: (message) => showToast({ message }),
  })

  const pwa = usePwaInstall()

  return (
    <div className="claret-room flex min-h-screen items-start justify-center p-2.5 sm:p-4 lg:items-center lg:px-8 lg:py-4">
      <div className="claret-shell mx-auto grid w-full max-w-[1780px] grid-cols-1 gap-4 rounded-[28px] p-3.5 sm:rounded-[34px] sm:p-5 lg:min-h-[calc(100dvh-2.25rem)] lg:grid-cols-[62px_minmax(0,1fr)] lg:gap-5">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenAddModal={handleOpenAddModal}
          isOpenMobile={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-col space-y-4">
          <Topbar
            activeTab={activeTab}
            monthLabel={monthLabel}
            theme={theme}
            onToggleTheme={toggleTheme}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            onOpenAddModal={handleOpenAddModal}
            onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          />

          <main key={activeTab} className="claret-view-enter flex-1 space-y-4">
            {activeTab === 'overview' && (
              <>
                <SummaryCards
                  balance={summary.balance}
                  totalIncome={summary.totalIncome}
                  totalExpense={summary.totalExpense}
                  incomeCount={summary.incomeCount}
                  expenseCount={summary.expenseCount}
                  comparison={momComparison}
                />

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                  <div className="xl:col-span-8">
                    <CashflowChart data={cashflowData} />
                  </div>
                  <div className="xl:col-span-4">
                    <SpendingDonutCard
                      transactions={monthlyTransactions}
                      categoryMap={categoryMap}
                      totalExpense={summary.totalExpense}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                  <div className="xl:col-span-8">
                    <TransactionList
                      compact
                      transactions={filteredTransactions}
                      categories={categories}
                      categoryMap={categoryMap}
                      filterType={filterType}
                      onFilterTypeChange={setFilterType}
                      selectedCategory={selectedCategory}
                      onCategoryChange={setSelectedCategory}
                      searchQuery={searchQuery}
                      onSearchChange={setSearchQuery}
                      onEditTransaction={handleOpenEditModal}
                      onDeleteTransaction={handleDeleteTransaction}
                    />
                  </div>
                  <div className="xl:col-span-4">
                    <CategoryBreakdown
                      showTopCategories={false}
                      transactions={monthlyTransactions}
                      categoryMap={categoryMap}
                      totalExpense={summary.totalExpense}
                      monthlyBudget={monthlyBudget}
                      onUpdateMonthlyBudget={setMonthlyBudget}
                    />
                  </div>
                </div>
              </>
            )}

            {activeTab === 'transactions' && (
              <TransactionList
                title="Toàn bộ"
                accentWord="giao dịch"
                transactions={filteredTransactions}
                categories={categories}
                categoryMap={categoryMap}
                filterType={filterType}
                onFilterTypeChange={setFilterType}
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onEditTransaction={handleOpenEditModal}
                onDeleteTransaction={handleDeleteTransaction}
              />
            )}

            {activeTab === 'budgets' && (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                <div className="xl:col-span-8">
                  <BudgetGrid
                    transactions={monthlyTransactions}
                    categories={categories}
                    categoryBudgets={categoryBudgets}
                    onUpdateCategoryBudget={handleUpdateCategoryBudget}
                  />
                </div>
                <div className="xl:col-span-4">
                  <CategoryBreakdown
                    transactions={monthlyTransactions}
                    categoryMap={categoryMap}
                    totalExpense={summary.totalExpense}
                    monthlyBudget={monthlyBudget}
                    onUpdateMonthlyBudget={setMonthlyBudget}
                  />
                </div>
              </div>
            )}

            {activeTab === 'analytics' && (
              <AnalyticsView
                transactions={transactions}
                selectedDate={selectedDate}
                categoryMap={categoryMap}
                savingsGoals={savingsGoals}
                onAddGoal={handleAddGoal}
                onContributeGoal={handleContributeGoal}
                onDeleteGoal={handleDeleteGoal}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                monthLabel={monthLabel}
                categories={categories}
                categoryMap={categoryMap}
                recurringItems={recurringItems}
                transactionCount={transactions.length}
                onAddCategory={handleAddCategory}
                onDeleteCategory={handleDeleteCategory}
                onAddRecurring={handleAddRecurring}
                onToggleRecurring={handleToggleRecurring}
                onDeleteRecurring={handleDeleteRecurring}
                onApplyRecurringToMonth={handleApplyRecurringToMonth}
                onExportCsv={handleExportCsv}
                onExportJson={handleExportJson}
                onImportJson={handleImportJson}
                onResetSampleData={handleResetSampleData}
                onClearAllData={handleClearAllData}
                cloudSync={cloudSync}
                pwa={{
                  canInstall: pwa.canInstall,
                  isInstalled: pwa.isInstalled,
                  onInstall: () => {
                    void pwa.promptInstall()
                  },
                }}
              />
            )}
          </main>
        </div>
      </div>

      {isModalOpen && (
        <AddTransactionModal
          key={editingTransaction?.id ?? `new-${defaultModalDate}`}
          isOpen={isModalOpen}
          categories={categories}
          editingTransaction={editingTransaction}
          defaultDate={defaultModalDate}
          onClose={() => {
            setIsModalOpen(false)
            setEditingTransaction(null)
          }}
          onSave={handleSaveTransaction}
        />
      )}

      {toast && (
        <div
          role="status"
          className="claret-modal claret-toast-enter fixed right-5 bottom-5 z-50 flex items-center gap-3 rounded-full py-2.5 pl-4 pr-3 text-sm text-[var(--ink)]"
        >
          <span className="max-w-64 truncate text-xs font-medium">
            {toast.message}
          </span>
          {toast.undoTransaction && (
            <button
              type="button"
              onClick={handleUndoDelete}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--brand)] px-3 py-1 text-xs font-semibold text-white transition hover:brightness-110"
            >
              <RotateCcw className="h-3 w-3" />
              Hoàn tác
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Đóng thông báo"
            className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--ink)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}

export default App
