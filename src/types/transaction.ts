export type TransactionType = 'income' | 'expense'

export type CategoryId = string

export type IconName =
  | 'home'
  | 'utensils'
  | 'shopping-bag'
  | 'car'
  | 'heart-pulse'
  | 'film'
  | 'briefcase'
  | 'laptop'
  | 'coffee'
  | 'zap'
  | 'graduation-cap'
  | 'plane'
  | 'gift'
  | 'more-horizontal'

export interface CategoryMeta {
  id: CategoryId
  label: string
  type: TransactionType
  color: string
  icon: IconName
  isCustom?: boolean
}

export interface Transaction {
  id: string
  title: string
  amount: number
  type: TransactionType
  category: CategoryId
  date: string // YYYY-MM-DD
  note?: string
}

export interface RecurringItem {
  id: string
  title: string
  amount: number
  type: TransactionType
  category: CategoryId
  dayOfMonth: number // 1..28
  note?: string
  active: boolean
}

export interface SavingsGoal {
  id: string
  title: string
  targetAmount: number
  savedAmount: number
  color: string
  deadline?: string // YYYY-MM-DD
}

export type AnalyticsPeriod = 'month' | 'quarter' | 'year'

export interface AppBackupData {
  version: 1
  exportedAt: string
  transactions: Transaction[]
  monthlyBudget: number
  categoryBudgets: Record<string, number>
  categories: CategoryMeta[]
  recurringItems: RecurringItem[]
  savingsGoals?: SavingsGoal[]
}
