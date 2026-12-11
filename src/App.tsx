import { useMemo, useState } from 'react'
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
  CASHFLOW_HISTORY,
  MONTHLY_BUDGET,
  SAMPLE_TRANSACTIONS,
} from './data/mockData'
import { useTheme } from './hooks/useTheme'
import type { CategoryId, Transaction, TransactionType } from './types/transaction'

function App() {
  const { theme, toggleTheme } = useTheme()
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const [transactions, setTransactions] = useState<Transaction[]>(SAMPLE_TRANSACTIONS)
  const [selectedDate, setSelectedDate] = useState(() => new Date(2026, 11, 1))
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all')
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  const monthKey = `${selectedDate.getFullYear()}-${String(
    selectedDate.getMonth() + 1,
  ).padStart(2, '0')}`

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

  const cashflowData = useMemo(() => {
    if (monthKey === '2026-12') {
      return CASHFLOW_HISTORY.map((item, idx) =>
        idx === CASHFLOW_HISTORY.length - 1
          ? { ...item, income: summary.totalIncome, expense: summary.totalExpense }
          : item,
      )
    }
    return CASHFLOW_HISTORY
  }, [monthKey, summary.totalIncome, summary.totalExpense])

  const handleAddTransaction = (newTx: Omit<Transaction, 'id'>) => {
    const created: Transaction = {
      ...newTx,
      id: `tx-${Date.now()}`,
    }
    setTransactions((prev) => [created, ...prev])
  }

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id))
  }

  return (
    <div className="claret-room min-h-screen px-3 py-4 sm:px-6 sm:py-6">
      <div className="claret-shell mx-auto grid max-w-[1440px] grid-cols-1 gap-6 rounded-[32px] p-4 sm:rounded-[40px] sm:p-6 lg:grid-cols-[68px_minmax(0,1fr)] lg:gap-7">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenAddModal={() => setIsAddModalOpen(true)}
          isOpenMobile={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        <div className="min-w-0 space-y-6">
          <Topbar
            activeTab={activeTab}
            monthLabel={monthLabel}
            theme={theme}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onToggleTheme={toggleTheme}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          />

          <main className="space-y-6">
            {activeTab === 'overview' && (
              <>
                <SummaryCards
                  balance={summary.balance}
                  totalIncome={summary.totalIncome}
                  totalExpense={summary.totalExpense}
                  incomeCount={summary.incomeCount}
                  expenseCount={summary.expenseCount}
                />

                <div className="grid grid-cols-1 gap-[18px] xl:grid-cols-12">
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

                <div className="grid grid-cols-1 gap-[18px] xl:grid-cols-12">
                  <div className="xl:col-span-8">
                    <TransactionList
                      transactions={filteredTransactions}
                      filterType={filterType}
                      onFilterTypeChange={setFilterType}
                      selectedCategory={selectedCategory}
                      onCategoryChange={setSelectedCategory}
                      searchQuery={searchQuery}
                      onSearchChange={setSearchQuery}
                      onDeleteTransaction={handleDeleteTransaction}
                    />
                  </div>
                  <div className="xl:col-span-4">
                    <CategoryBreakdown
                      transactions={monthlyTransactions}
                      totalExpense={summary.totalExpense}
                      monthlyBudget={MONTHLY_BUDGET}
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
                onDeleteTransaction={handleDeleteTransaction}
              />
            )}

            {activeTab === 'budgets' && (
              <div className="grid grid-cols-1 gap-[18px] xl:grid-cols-12">
                <div className="xl:col-span-8">
                  <BudgetGrid transactions={monthlyTransactions} />
                </div>
                <div className="xl:col-span-4">
                  <CategoryBreakdown
                    transactions={monthlyTransactions}
                    totalExpense={summary.totalExpense}
                    monthlyBudget={MONTHLY_BUDGET}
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
                <div className="grid grid-cols-1 gap-[18px] xl:grid-cols-12">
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
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddTransaction}
      />
    </div>
  )
}

export default App
