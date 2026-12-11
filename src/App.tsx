import { RotateCcw, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AddTransactionModal } from './components/AddTransactionModal'
import { BudgetGrid } from './components/BudgetGrid'
import { CashflowChart } from './components/CashflowChart'
import { CategoryBreakdown } from './components/CategoryBreakdown'
import { Sidebar, type DashboardTab } from './components/Sidebar'
import { SpendingDonutCard } from './components/SpendingDonutCard'
import { SummaryCards } from './components/SummaryCards'
import { Topbar } from './components/Topbar'
import { TransactionList } from './components/TransactionList'
import {
  createInitialTransactions,
  DEFAULT_CATEGORY_BUDGETS,
  DEFAULT_MONTHLY_BUDGET,
  type MonthlyCashflowPoint,
} from './data/mockData'
import { useLocalStorage } from './hooks/useLocalStorage'
import { useTheme } from './hooks/useTheme'
import type { CategoryId, Transaction, TransactionType } from './types/transaction'

function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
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
    Partial<Record<CategoryId, number>>
  >('expense-tracker-category-budgets-v1', DEFAULT_CATEGORY_BUDGETS)

  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all')
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [deletedUndo, setDeletedUndo] = useState<Transaction | null>(null)
  const undoTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
    }
  }, [])

  const monthKey = getMonthKey(selectedDate)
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

  const summary = useMemo(() => {
    let totalIncome = 0
    let totalExpense = 0
    let incomeCount = 0
    let expenseCount = 0

    for (const tx of monthlyTransactions) {
      if (tx.type === 'income') {
        totalIncome += tx.amount
        incomeCount += 1
      } else {
        totalExpense += tx.amount
        expenseCount += 1
      }
    }

    return {
      balance: totalIncome - totalExpense,
      totalIncome,
      totalExpense,
      incomeCount,
      expenseCount,
    }
  }, [monthlyTransactions])

  // Dynamically compute 6-month cashflow ending at selectedDate
  const cashflowData = useMemo<MonthlyCashflowPoint[]>(() => {
    const points: MonthlyCashflowPoint[] = []

    for (let offset = -5; offset <= 0; offset += 1) {
      const d = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + offset, 1)
      const key = getMonthKey(d)
      let income = 0
      let expense = 0

      for (const tx of transactions) {
        if (!tx.date.startsWith(key)) continue
        if (tx.type === 'income') income += tx.amount
        else expense += tx.amount
      }

      points.push({
        monthKey: key,
        month: `T${d.getMonth() + 1}`,
        income,
        expense,
        isSelected: offset === 0,
      })
    }

    return points
  }, [transactions, selectedDate])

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
      return
    }

    const created: Transaction = {
      ...data,
      id: `tx-${Date.now()}`,
    }
    setTransactions((prev) => [created, ...prev])
  }

  const handleDeleteTransaction = (id: string) => {
    const target = transactions.find((tx) => tx.id === id)
    if (!target) return

    setTransactions((prev) => prev.filter((tx) => tx.id !== id))
    setDeletedUndo(target)

    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
    undoTimerRef.current = window.setTimeout(() => {
      setDeletedUndo(null)
    }, 5000)
  }

  const handleUndoDelete = () => {
    if (!deletedUndo) return
    setTransactions((prev) => [deletedUndo, ...prev])
    setDeletedUndo(null)
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current)
  }

  const handleUpdateCategoryBudget = (categoryId: CategoryId, nextLimit: number) => {
    setCategoryBudgets((prev) => ({
      ...prev,
      [categoryId]: nextLimit,
    }))
  }

  return (
    <div className="claret-room min-h-screen p-2 sm:p-3 lg:p-4">
      <div className="claret-shell mx-auto grid min-h-[calc(100dvh-2rem)] w-full grid-cols-1 gap-4 rounded-[28px] p-3.5 sm:rounded-[34px] sm:p-5 lg:grid-cols-[62px_minmax(0,1fr)] lg:gap-5">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenAddModal={handleOpenAddModal}
          isOpenMobile={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        <div className="min-w-0 space-y-4">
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

          <main key={activeTab} className="claret-view-enter space-y-4">
            {activeTab === 'overview' && (
              <>
                <SummaryCards
                  balance={summary.balance}
                  totalIncome={summary.totalIncome}
                  totalExpense={summary.totalExpense}
                  incomeCount={summary.incomeCount}
                  expenseCount={summary.expenseCount}
                />

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                  <div className="xl:col-span-8">
                    <CashflowChart data={cashflowData} />
                  </div>
                  <div className="xl:col-span-4">
                    <SpendingDonutCard
                      transactions={monthlyTransactions}
                      totalExpense={summary.totalExpense}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                  <div className="xl:col-span-8">
                    <TransactionList
                      compact
                      transactions={filteredTransactions}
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
              <div className="grid grid-cols-1 gap-[18px] xl:grid-cols-12">
                <div className="xl:col-span-8">
                  <BudgetGrid
                    transactions={monthlyTransactions}
                    categoryBudgets={categoryBudgets}
                    onUpdateCategoryBudget={handleUpdateCategoryBudget}
                  />
                </div>
                <div className="xl:col-span-4">
                  <CategoryBreakdown
                    transactions={monthlyTransactions}
                    totalExpense={summary.totalExpense}
                    monthlyBudget={monthlyBudget}
                    onUpdateMonthlyBudget={setMonthlyBudget}
                  />
                </div>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="space-y-6">
                <SummaryCards
                  balance={summary.balance}
                  totalIncome={summary.totalIncome}
                  totalExpense={summary.totalExpense}
                  incomeCount={summary.incomeCount}
                  expenseCount={summary.expenseCount}
                />
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                  <div className="xl:col-span-8">
                    <CashflowChart data={cashflowData} />
                  </div>
                  <div className="xl:col-span-4">
                    <SpendingDonutCard
                      transactions={monthlyTransactions}
                      totalExpense={summary.totalExpense}
                    />
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      <AddTransactionModal
        isOpen={isModalOpen}
        editingTransaction={editingTransaction}
        defaultDate={defaultModalDate}
        onClose={() => {
          setIsModalOpen(false)
          setEditingTransaction(null)
        }}
        onSave={handleSaveTransaction}
      />

      {deletedUndo && (
        <div
          role="status"
          className="claret-modal claret-toast-enter fixed right-5 bottom-5 z-50 flex items-center gap-3 rounded-full py-2.5 pl-4 pr-3 text-sm text-[var(--ink)]"
        >
          <span className="max-w-52 truncate text-xs font-medium">
            Đã xóa &ldquo;{deletedUndo.title}&rdquo;
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--brand)] px-3 py-1 text-xs font-semibold text-white transition hover:brightness-110"
          >
            <RotateCcw className="h-3 w-3" />
            Hoàn tác
          </button>
          <button
            type="button"
            onClick={() => setDeletedUndo(null)}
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
