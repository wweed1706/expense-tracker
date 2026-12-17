export type TransactionType = 'income' | 'expense' | 'transfer'
export type CategoryTransactionType = 'income' | 'expense'

export type CategoryId = string

export type WalletType = 'cash' | 'bank' | 'ewallet' | 'credit'

export type WalletIconName = 'wallet' | 'landmark' | 'smartphone' | 'credit-card'

export interface Wallet {
  id: string
  name: string
  type: WalletType
  initialBalance: number
  color: string
  icon: WalletIconName
  isDefault?: boolean
}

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
  type: CategoryTransactionType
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
  walletId?: string
  toWalletId?: string
  date: string // YYYY-MM-DD
  note?: string
}

export interface RecurringItem {
  id: string
  title: string
  amount: number
  type: CategoryTransactionType
  category: CategoryId
  walletId?: string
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

export type DebtType = 'lend' | 'borrow'
export type DebtStatus = 'open' | 'settled'

export interface DebtItem {
  id: string
  type: DebtType // 'lend' = Cho vay (Phải thu), 'borrow' = Đi vay (Phải trả)
  personName: string
  amount: number
  paidAmount: number
  walletId?: string
  dueDate?: string // YYYY-MM-DD
  note?: string
  status: DebtStatus
  createdAt?: string
}

import type { LifeState } from './life'

export type AnalyticsPeriod = 'month' | 'quarter' | 'year'

export interface AppBackupData {
  version: 1 | 2 | 3
  exportedAt: string
  wallets?: Wallet[]
  transactions: Transaction[]
  monthlyBudget: number
  categoryBudgets: Record<string, number>
  categories: CategoryMeta[]
  recurringItems: RecurringItem[]
  savingsGoals?: SavingsGoal[]
  debts?: DebtItem[]
  lifeState?: LifeState
}
