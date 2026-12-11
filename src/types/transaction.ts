export type TransactionType = 'income' | 'expense'

export type CategoryId =
  | 'food'
  | 'housing'
  | 'transport'
  | 'shopping'
  | 'entertainment'
  | 'health'
  | 'salary'
  | 'freelance'
  | 'other'

export interface CategoryMeta {
  id: CategoryId
  label: string
  type: TransactionType
  color: string
  bgClass: string
  textClass: string
  barClass: string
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
