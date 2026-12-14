import { Loader2, RotateCcw, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { AiChatBubble } from './components/AiChatBubble'
import { BudgetAlertBanner } from './components/BudgetAlertBanner'
import { CashflowChart } from './components/CashflowChart'
import { CategoryBreakdown } from './components/CategoryBreakdown'
import { Sidebar, type DashboardTab } from './components/Sidebar'
import { SpendingDonutCard } from './components/SpendingDonutCard'
import { SummaryCards, type PeriodComparison } from './components/SummaryCards'
import { Topbar } from './components/Topbar'
import { TransactionList } from './components/TransactionList'
import { WalletStrip } from './components/WalletStrip'
import {
  buildCategoryMap,
  createInitialTransactions,
  DEFAULT_CATEGORIES,
  DEFAULT_CATEGORY_BUDGETS,
  DEFAULT_MONTHLY_BUDGET,
  DEFAULT_RECURRING_ITEMS,
  DEFAULT_SAVINGS_GOALS,
  DEFAULT_WALLETS,
  getDefaultWalletId,
  type MonthlyCashflowPoint,
} from './data/mockData'
import { usePwaInstall } from './hooks/usePwaInstall'
import { useSupabaseFinance } from './hooks/useSupabaseFinance'
import { useTheme } from './hooks/useTheme'
import type {
  CategoryId,
  CategoryMeta,
  DebtItem,
  RecurringItem,
  SavingsGoal,
  Transaction,
  TransactionType,
  Wallet,
} from './types/transaction'
import {
  exportAppBackupToJson,
  exportTransactionsToCsv,
  parseBackupJson,
} from './utils/backup'
import {
  checkTransactionBudgetImpact,
  computeBudgetAlerts,
} from './utils/budgetAlerts'
import {
  buildSixMonthCashflow,
  calcPctDelta,
  computeWalletBalances,
  getMonthKey,
  summarizeTransactions,
} from './utils/finance'

const AuthScreen = lazy(() =>
  import('./components/AuthScreen').then((m) => ({ default: m.AuthScreen })),
)
const WalletsView = lazy(() =>
  import('./components/WalletsView').then((m) => ({ default: m.WalletsView })),
)
const DebtsView = lazy(() =>
  import('./components/DebtsView').then((m) => ({ default: m.DebtsView })),
)
const AnalyticsView = lazy(() =>
  import('./components/AnalyticsView').then((m) => ({ default: m.AnalyticsView })),
)
const BudgetGrid = lazy(() =>
  import('./components/BudgetGrid').then((m) => ({ default: m.BudgetGrid })),
)
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView })),
)
const AddTransactionModal = lazy(() =>
  import('./components/AddTransactionModal').then((m) => ({
    default: m.AddTransactionModal,
  })),
)
const ReceiptScannerModal = lazy(() =>
  import('./components/ReceiptScannerModal').then((m) => ({
    default: m.ReceiptScannerModal,
  })),
)

function ViewFallback() {
  return (
    <div className="claret-card flex min-h-[320px] items-center justify-center rounded-[26px] p-8">
      <div className="flex items-center gap-2 text-xs font-medium text-[var(--muted)]">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--brand)]" />
        <span>Đang tải giao diện...</span>
      </div>
    </div>
  )
}

interface ToastState {
  message: string
  undoTransaction?: Transaction
}

function App() {
  const { theme, toggleTheme } = useTheme()
  const cloud = useSupabaseFinance()
  const pwa = usePwaInstall()

  const {
    wallets,
    transactions,
    monthlyBudget,
    categoryBudgets,
    categories,
    recurringItems,
    savingsGoals,
    debts,
  } = cloud.state

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all')
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>('all')
  const [selectedWallet, setSelectedWallet] = useState<'all' | string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [modalDraft, setModalDraft] = useState<Omit<Transaction, 'id'> | null>(null)
  const [modalInitialType, setModalInitialType] = useState<TransactionType>('expense')
  const [modalInitialWalletId, setModalInitialWalletId] = useState<string | undefined>(
    undefined,
  )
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

  const isDashboardReady = Boolean(cloud.user && cloud.dataReady)

  // Keyboard shortcuts: N = add transaction, 1-6 = switch dashboard tabs
  useEffect(() => {
    if (!isDashboardReady) return

    const tabMap: Record<string, DashboardTab> = {
      '1': 'overview',
      '2': 'wallets',
      '3': 'transactions',
      '4': 'debts',
      '5': 'budgets',
      '6': 'analytics',
      '7': 'settings',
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
        setModalInitialType('expense')
        setModalInitialWalletId(undefined)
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
  }, [isDashboardReady, isModalOpen])

  const categoryMap = useMemo(() => buildCategoryMap(categories), [categories])
  const walletMap = useMemo(
    () =>
      wallets.reduce<Record<string, Wallet>>((acc, w) => {
        acc[w.id] = w
        return acc
      }, {}),
    [wallets],
  )
  const walletBalances = useMemo(
    () => computeWalletBalances(wallets, transactions),
    [wallets, transactions],
  )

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
    const defaultWalletId = getDefaultWalletId(wallets)
    return monthlyTransactions.filter((tx) => {
      if (filterType !== 'all' && tx.type !== filterType) return false
      if (selectedCategory !== 'all' && tx.category !== selectedCategory) return false
      if (selectedWallet !== 'all') {
        const txSource = tx.walletId ?? defaultWalletId
        const matchSource = txSource === selectedWallet
        const matchDest = tx.type === 'transfer' && tx.toWalletId === selectedWallet
        if (!matchSource && !matchDest) return false
      }
      if (query) {
        const matchTitle = tx.title.toLowerCase().includes(query)
        const matchNote = tx.note?.toLowerCase().includes(query) ?? false
        if (!matchTitle && !matchNote) return false
      }
      return true
    })
  }, [
    monthlyTransactions,
    filterType,
    selectedCategory,
    selectedWallet,
    searchQuery,
    wallets,
  ])

  const summary = useMemo(
    () => summarizeTransactions(monthlyTransactions),
    [monthlyTransactions],
  )

  const budgetAlerts = useMemo(
    () =>
      computeBudgetAlerts(
        monthlyTransactions,
        categories,
        monthlyBudget,
        categoryBudgets,
      ),
    [monthlyTransactions, categories, monthlyBudget, categoryBudgets],
  )

  const momComparison = useMemo<PeriodComparison>(() => {
    let prevIncome = 0
    let prevExpense = 0

    for (const tx of transactions) {
      if (tx.type === 'transfer') continue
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
    setModalDraft(null)
    setModalInitialType('expense')
    setModalInitialWalletId(undefined)
    setIsModalOpen(true)
  }

  const handleOpenTransferModal = (sourceWalletId?: string) => {
    setEditingTransaction(null)
    setModalDraft(null)
    setModalInitialType('transfer')
    setModalInitialWalletId(sourceWalletId)
    setIsModalOpen(true)
  }

  const handleOpenPrefilledModal = (draft: Omit<Transaction, 'id'>) => {
    setEditingTransaction(null)
    setModalDraft(draft)
    setModalInitialType(draft.type)
    setModalInitialWalletId(draft.walletId)
    setIsModalOpen(true)
  }

  const handleOpenEditModal = (tx: Transaction) => {
    setEditingTransaction(tx)
    setModalDraft(null)
    setModalInitialType(tx.type)
    setModalInitialWalletId(tx.walletId)
    setIsModalOpen(true)
  }

  const handleSaveTransaction = (
    data: Omit<Transaction, 'id'>,
    editingId?: string,
  ) => {
    const budgetWarn =
      data.date.startsWith(monthKey) && data.type === 'expense'
        ? checkTransactionBudgetImpact(
            monthlyTransactions,
            data,
            editingId,
            categoryMap[data.category]?.label ?? data.category,
            categoryBudgets[data.category] ?? 0,
          )
        : null

    if (editingId) {
      cloud.saveTransaction({ ...data, id: editingId }, true)
      showToast(
        { message: budgetWarn ?? `Đã cập nhật "${data.title}"` },
        budgetWarn ? 6000 : 4500,
      )
      return
    }

    const created: Transaction = {
      ...data,
      id: `tx-${Date.now()}`,
    }
    cloud.saveTransaction(created, false)
    showToast(
      {
        message:
          budgetWarn ??
          (data.type === 'transfer'
            ? `Đã chuyển tiền: "${data.title}"`
            : `Đã thêm "${data.title}"`),
      },
      budgetWarn ? 6000 : 4500,
    )
  }

  const handleDeleteTransaction = (id: string) => {
    const target = transactions.find((tx) => tx.id === id)
    if (!target) return

    cloud.removeTransaction(id)
    showToast(
      { message: `Đã xóa "${target.title}"`, undoTransaction: target },
      5500,
    )
  }

  const handleUndoDelete = () => {
    if (!toast?.undoTransaction) return
    const restored = toast.undoTransaction
    cloud.saveTransaction(restored, false)
    setToast(null)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
  }

  const handleSaveWallet = (wallet: Wallet, isEdit: boolean) => {
    cloud.saveWallet(wallet, isEdit)
    showToast({
      message: isEdit
        ? `Đã cập nhật ví "${wallet.name}"`
        : `Đã tạo ví "${wallet.name}"`,
    })
  }

  const handleDeleteWallet = (walletId: string) => {
    const target = wallets.find((w) => w.id === walletId)
    if (!target) return
    const ok = cloud.removeWallet(walletId)
    if (!ok) {
      showToast({ message: 'Cần giữ lại ít nhất 1 ví để ghi nhận giao dịch' })
      return
    }
    if (selectedWallet === walletId) setSelectedWallet('all')
    showToast({
      message: `Đã xóa ví "${target.name}" (giao dịch cũ được chuyển về ví mặc định)`,
    })
  }

  const handleFilterTransactionsByWallet = (walletId: string) => {
    setSelectedWallet(walletId)
    setActiveTab('transactions')
  }

  const handleUpdateMonthlyBudget = (nextBudget: number) => {
    cloud.saveBudgets(nextBudget, categoryBudgets)
  }

  const handleUpdateCategoryBudget = (categoryId: CategoryId, nextLimit: number) => {
    cloud.saveBudgets(monthlyBudget, {
      ...categoryBudgets,
      [categoryId]: nextLimit,
    })
  }

  const handleAddCategory = (category: Omit<CategoryMeta, 'id' | 'isCustom'>) => {
    const created: CategoryMeta = {
      ...category,
      id: `cat-${Date.now()}`,
      isCustom: true,
    }
    cloud.saveCategory(created)
    showToast({ message: `Đã thêm danh mục "${created.label}"` })
  }

  const handleDeleteCategory = (id: CategoryId) => {
    const target = categories.find((c) => c.id === id)
    if (!target?.isCustom) return
    cloud.removeCategory(id)
    if (selectedCategory === id) setSelectedCategory('all')
    showToast({ message: `Đã xóa danh mục "${target.label}"` })
  }

  const handleAddRecurring = (item: Omit<RecurringItem, 'id'>) => {
    const created: RecurringItem = {
      ...item,
      walletId: item.walletId ?? getDefaultWalletId(wallets),
      id: `rec-${Date.now()}`,
    }
    cloud.saveRecurring(created, false)
    showToast({ message: `Đã thêm khoản định kỳ "${created.title}"` })
  }

  const handleToggleRecurring = (id: string) => {
    const target = recurringItems.find((item) => item.id === id)
    if (!target) return
    cloud.saveRecurring({ ...target, active: !target.active }, true)
  }

  const handleDeleteRecurring = (id: string) => {
    cloud.removeRecurring(id)
  }

  const handleApplyRecurringToMonth = () => {
    const activeItems = recurringItems.filter((item) => item.active)
    if (activeItems.length === 0) return

    const defaultWalletId = getDefaultWalletId(wallets)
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
          walletId: item.walletId ?? defaultWalletId,
          date: dateStr,
          note: item.note ?? 'Tạo từ giao dịch định kỳ',
        })
      }
    }

    if (toCreate.length === 0) {
      showToast({ message: `Tất cả khoản định kỳ đã có trong ${monthLabel}` })
      return
    }

    cloud.addTransactionsBatch(toCreate)
    showToast({
      message: `Đã tạo ${toCreate.length} giao dịch định kỳ cho ${monthLabel}`,
    })
  }

  const handleAddGoal = (goal: Omit<SavingsGoal, 'id'>) => {
    const created: SavingsGoal = {
      ...goal,
      id: `goal-${Date.now()}`,
    }
    cloud.saveGoal(created, false)
    showToast({ message: `Đã tạo mục tiêu "${created.title}"` })
  }

  const handleContributeGoal = (id: string, amount: number) => {
    const target = savingsGoals.find((g) => g.id === id)
    if (!target) return
    cloud.saveGoal({ ...target, savedAmount: target.savedAmount + amount }, true)
    showToast({ message: `Đã nạp thêm vào "${target.title}"` })
  }

  const handleDeleteGoal = (id: string) => {
    const target = savingsGoals.find((g) => g.id === id)
    cloud.removeGoal(id)
    if (target) {
      showToast({ message: `Đã xóa mục tiêu "${target.title}"` })
    }
  }

  const handleSaveDebt = (debt: DebtItem, isEdit: boolean) => {
    cloud.saveDebt(debt, isEdit)
    showToast({
      message: isEdit
        ? `Đã cập nhật khoản nợ với ${debt.personName}`
        : `Đã ghi nhận khoản ${debt.type === 'lend' ? 'cho vay' : 'đi vay'}: ${debt.personName}`,
    })
  }

  const handleDeleteDebt = (id: string) => {
    const target = debts.find((d) => d.id === id)
    cloud.removeDebt(id)
    if (target) {
      showToast({ message: `Đã xóa khoản nợ với ${target.personName}` })
    }
  }

  const handleRecordDebtPayment = ({
    debt,
    payAmount,
    walletId,
    syncWallet,
  }: {
    debt: DebtItem
    payAmount: number
    walletId: string
    syncWallet: boolean
  }) => {
    const nextPaid = Math.min(debt.amount, debt.paidAmount + payAmount)
    const settled = nextPaid >= debt.amount
    const updatedDebt: DebtItem = {
      ...debt,
      paidAmount: nextPaid,
      walletId,
      status: settled ? 'settled' : 'open',
    }
    cloud.saveDebt(updatedDebt, true)

    if (syncWallet) {
      const todayIso = new Date().toISOString().slice(0, 10)
      const tx: Transaction = {
        id: `tx-debt-${Date.now()}`,
        title:
          debt.type === 'lend'
            ? `Thu nợ: ${debt.personName}`
            : `Trả nợ: ${debt.personName}`,
        amount: payAmount,
        type: debt.type === 'lend' ? 'income' : 'expense',
        category: debt.type === 'lend' ? 'salary' : 'other',
        walletId,
        date: todayIso,
        note: settled ? 'Tất toán khoản trong Sổ nợ' : 'Thanh toán một phần trong Sổ nợ',
      }
      cloud.saveTransaction(tx, false)
    }

    showToast({
      message: settled
        ? `Đã tất toán khoản nợ với ${debt.personName}`
        : `Đã cập nhật thanh toán cho ${debt.personName}`,
    })
  }

  const handleExportCsv = () => {
    exportTransactionsToCsv(transactions, categoryMap, walletMap)
    showToast({ message: 'Đã xuất file CSV (hỗ trợ Excel tiếng Việt)' })
  }

  const handleExportJson = () => {
    exportAppBackupToJson({
      wallets,
      transactions,
      monthlyBudget,
      categoryBudgets,
      categories,
      recurringItems,
      savingsGoals,
      debts,
    })
    showToast({ message: 'Đã tải xuống file sao lưu JSON' })
  }

  const handleImportJson = (rawText: string) => {
    const parsed = parseBackupJson(rawText)
    if (!parsed) {
      showToast({ message: 'File JSON không hợp lệ, vui lòng kiểm tra lại' })
      return
    }
    const nextWallets =
      parsed.wallets && parsed.wallets.length > 0 ? parsed.wallets : wallets
    const fallbackWalletId = getDefaultWalletId(nextWallets)

    cloud.replaceAllData({
      wallets: nextWallets,
      transactions: parsed.transactions.map((tx) => ({
        ...tx,
        walletId: tx.walletId ?? fallbackWalletId,
      })),
      monthlyBudget: parsed.monthlyBudget,
      categoryBudgets:
        Object.keys(parsed.categoryBudgets).length > 0
          ? parsed.categoryBudgets
          : categoryBudgets,
      categories: parsed.categories.length > 0 ? parsed.categories : categories,
      recurringItems:
        parsed.recurringItems.length > 0 ? parsed.recurringItems : recurringItems,
      savingsGoals: parsed.savingsGoals ?? savingsGoals,
      debts: parsed.debts ?? debts,
    })
    showToast({
      message: `Đã khôi phục ${parsed.transactions.length} giao dịch và đồng bộ lên Supabase`,
    })
  }

  const handleResetSampleData = () => {
    cloud.replaceAllData({
      wallets: DEFAULT_WALLETS.map((w) => ({ ...w })),
      transactions: createInitialTransactions(),
      monthlyBudget: DEFAULT_MONTHLY_BUDGET,
      categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
      categories: [...DEFAULT_CATEGORIES],
      recurringItems: [...DEFAULT_RECURRING_ITEMS],
      savingsGoals: [...DEFAULT_SAVINGS_GOALS],
      debts: [],
    })
    showToast({ message: 'Đã nạp dữ liệu mẫu (gồm 4 ví) và lưu lên Supabase' })
  }

  const handleClearAllData = () => {
    cloud.clearTransactions()
    showToast({ message: 'Đã xóa toàn bộ giao dịch trên Supabase' })
  }

  const handleSignOut = async () => {
    setIsModalOpen(false)
    setEditingTransaction(null)
    setToast(null)
    setActiveTab('overview')
    setSelectedWallet('all')
    await cloud.signOut()
  }

  // 1. Loading session or fetching user's cloud data
  if (cloud.authLoading || (cloud.user && !cloud.dataReady)) {
    return (
      <div className="claret-room flex min-h-screen items-center justify-center p-4">
        <div className="claret-card flex flex-col items-center gap-3 rounded-[28px] px-8 py-7 text-center">
          <div className="h-12 w-12 overflow-hidden rounded-[14px] shadow-md shadow-[var(--brand)]/30">
            <img
              src="/icon-192.png"
              alt="ExpenseFlow"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand)]" />
            <span>
              {cloud.authLoading
                ? 'Đang kiểm tra phiên đăng nhập...'
                : 'Đang tải dữ liệu từ Supabase...'}
            </span>
          </div>
        </div>
      </div>
    )
  }

  // 2. Auth Gate: must sign up / sign in before accessing the app
  if (!cloud.user) {
    return (
      <Suspense
        fallback={
          <div className="claret-room flex min-h-screen items-center justify-center p-4">
            <ViewFallback />
          </div>
        }
      >
        <AuthScreen
          isConfigured={cloud.isConfigured}
          sessionExpired={cloud.sessionExpired}
          theme={theme}
          onToggleTheme={toggleTheme}
          onSignIn={cloud.signIn}
          onSignUp={cloud.signUp}
          onResendConfirmation={cloud.resendConfirmation}
        />
      </Suspense>
    )
  }

  const userLabel =
    (cloud.user.user_metadata?.full_name as string | undefined) ||
    (cloud.user.user_metadata?.name as string | undefined) ||
    cloud.user.email ||
    'Tài khoản'

  return (
    <div className="claret-room flex min-h-screen items-start justify-center p-2.5 sm:p-4 lg:items-center lg:px-8 lg:py-4">
      <div className="claret-shell mx-auto grid w-full max-w-[1780px] grid-cols-1 gap-4 rounded-[28px] p-3.5 sm:rounded-[34px] sm:p-5 lg:min-h-[calc(100dvh-2.25rem)] lg:grid-cols-[62px_minmax(0,1fr)] lg:gap-5">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenAddModal={handleOpenAddModal}
          onSignOut={() => void handleSignOut()}
          isOpenMobile={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-col space-y-4">
          <Topbar
            activeTab={activeTab}
            monthLabel={monthLabel}
            theme={theme}
            userLabel={userLabel}
            syncStatus={cloud.syncStatus}
            realtimeConnected={cloud.realtimeConnected}
            onRetrySave={() => void cloud.saveNow()}
            onToggleTheme={toggleTheme}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            onOpenAddModal={handleOpenAddModal}
            onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          />

          {cloud.syncStatus === 'error' && cloud.errorMessage && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] bg-[var(--red-bg)] px-4 py-2.5 text-xs font-medium text-[var(--red)]"
            >
              <span>{cloud.errorMessage}</span>
              <button
                type="button"
                onClick={() => void cloud.reloadFromCloud()}
                className="rounded-full bg-[var(--red)] px-3 py-1 text-[11px] font-semibold text-white"
              >
                Tải lại
              </button>
            </div>
          )}

          <main key={activeTab} className="claret-view-enter flex-1 space-y-4">
            {activeTab === 'overview' && (
              <>
                <BudgetAlertBanner
                  alerts={budgetAlerts}
                  onOpenBudgetsTab={() => setActiveTab('budgets')}
                />

                <SummaryCards
                  balance={summary.balance}
                  totalIncome={summary.totalIncome}
                  totalExpense={summary.totalExpense}
                  incomeCount={summary.incomeCount}
                  expenseCount={summary.expenseCount}
                  comparison={momComparison}
                />

                <WalletStrip
                  items={walletBalances.items}
                  totalNetWorth={walletBalances.totalNetWorth}
                  onSelectWallet={handleFilterTransactionsByWallet}
                  onOpenWalletsTab={() => setActiveTab('wallets')}
                  onOpenTransferModal={() => handleOpenTransferModal()}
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
                      wallets={wallets}
                      walletMap={walletMap}
                      filterType={filterType}
                      onFilterTypeChange={setFilterType}
                      selectedCategory={selectedCategory}
                      onCategoryChange={setSelectedCategory}
                      selectedWallet={selectedWallet}
                      onWalletChange={setSelectedWallet}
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
                      onUpdateMonthlyBudget={handleUpdateMonthlyBudget}
                    />
                  </div>
                </div>
              </>
            )}

            {activeTab === 'wallets' && (
              <Suspense fallback={<ViewFallback />}>
                <WalletsView
                  items={walletBalances.items}
                  totalNetWorth={walletBalances.totalNetWorth}
                  onSaveWallet={handleSaveWallet}
                  onDeleteWallet={handleDeleteWallet}
                  onOpenTransferModal={handleOpenTransferModal}
                  onFilterTransactionsByWallet={handleFilterTransactionsByWallet}
                />
              </Suspense>
            )}

            {activeTab === 'transactions' && (
              <TransactionList
                title="Toàn bộ"
                accentWord="giao dịch"
                transactions={filteredTransactions}
                categories={categories}
                categoryMap={categoryMap}
                wallets={wallets}
                walletMap={walletMap}
                filterType={filterType}
                onFilterTypeChange={setFilterType}
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
                selectedWallet={selectedWallet}
                onWalletChange={setSelectedWallet}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onEditTransaction={handleOpenEditModal}
                onDeleteTransaction={handleDeleteTransaction}
              />
            )}

            {activeTab === 'debts' && (
              <Suspense fallback={<ViewFallback />}>
                <DebtsView
                  debts={debts}
                  wallets={wallets}
                  walletMap={walletMap}
                  onSaveDebt={handleSaveDebt}
                  onDeleteDebt={handleDeleteDebt}
                  onRecordDebtPayment={handleRecordDebtPayment}
                />
              </Suspense>
            )}

            {activeTab === 'budgets' && (
              <Suspense fallback={<ViewFallback />}>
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
                      onUpdateMonthlyBudget={handleUpdateMonthlyBudget}
                    />
                  </div>
                </div>
              </Suspense>
            )}

            {activeTab === 'analytics' && (
              <Suspense fallback={<ViewFallback />}>
                <AnalyticsView
                  transactions={transactions}
                  selectedDate={selectedDate}
                  categoryMap={categoryMap}
                  savingsGoals={savingsGoals}
                  onAddGoal={handleAddGoal}
                  onContributeGoal={handleContributeGoal}
                  onDeleteGoal={handleDeleteGoal}
                />
              </Suspense>
            )}

            {activeTab === 'settings' && (
              <Suspense fallback={<ViewFallback />}>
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
                  cloudSync={{
                    user: cloud.user,
                    status: cloud.syncStatus,
                    lastSyncedAt: cloud.lastSyncedAt,
                    errorMessage: cloud.errorMessage,
                    updateDisplayName: async (fullName: string) => {
                      const res = await cloud.updateDisplayName(fullName)
                      if (!res.error) {
                        showToast({ message: 'Đã cập nhật tên hiển thị' })
                      }
                      return res
                    },
                    signOut: handleSignOut,
                    saveNow: cloud.saveNow,
                    reloadFromCloud: cloud.reloadFromCloud,
                  }}
                  pwa={{
                    canInstall: pwa.canInstall,
                    isInstalled: pwa.isInstalled,
                    onInstall: () => {
                      void pwa.promptInstall()
                    },
                  }}
                />
              </Suspense>
            )}
          </main>
        </div>
      </div>

      {isModalOpen && (
        <Suspense fallback={null}>
          <AddTransactionModal
            key={`${editingTransaction?.id ?? (modalDraft ? 'draft' : 'new')}-${modalInitialType}-${modalInitialWalletId ?? 'def'}-${defaultModalDate}`}
            isOpen={isModalOpen}
            categories={categories}
            wallets={wallets}
            editingTransaction={editingTransaction}
            initialDraft={modalDraft}
            initialType={modalInitialType}
            initialWalletId={modalInitialWalletId}
            defaultDate={defaultModalDate}
            onClose={() => {
              setIsModalOpen(false)
              setEditingTransaction(null)
              setModalDraft(null)
            }}
            onSave={handleSaveTransaction}
          />
        </Suspense>
      )}

      {isReceiptModalOpen && (
        <Suspense fallback={null}>
          <ReceiptScannerModal
            isOpen={isReceiptModalOpen}
            categories={categories}
            wallets={wallets}
            onClose={() => setIsReceiptModalOpen(false)}
            onConfirmExtracted={handleOpenPrefilledModal}
          />
        </Suspense>
      )}

      <AiChatBubble
        transactions={transactions}
        selectedDate={selectedDate}
        categories={categories}
        categoryMap={categoryMap}
        wallets={wallets}
        walletMap={walletMap}
        monthlyBudget={monthlyBudget}
        savingsGoals={savingsGoals}
        onQuickSave={(tx) => handleSaveTransaction(tx)}
        onOpenPrefilledModal={handleOpenPrefilledModal}
        onOpenReceiptScanner={() => setIsReceiptModalOpen(true)}
      />

      {toast && (
        <div
          role="status"
          className="claret-modal claret-toast-enter fixed right-4 bottom-22 z-50 flex items-center gap-3 rounded-full py-2.5 pl-4 pr-3 text-sm text-[var(--ink)] sm:right-5"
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
