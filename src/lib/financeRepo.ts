import type { SupabaseClient } from '@supabase/supabase-js'
import {
  DEFAULT_CATEGORIES,
  DEFAULT_CATEGORY_BUDGETS,
  DEFAULT_MONTHLY_BUDGET,
  DEFAULT_WALLETS,
  getDefaultWalletId,
} from '../data/mockData'
import type {
  AppBackupData,
  CategoryId,
  CategoryMeta,
  CategoryTransactionType,
  DebtItem,
  DebtStatus,
  DebtType,
  IconName,
  RecurringItem,
  SavingsGoal,
  Transaction,
  TransactionType,
  Wallet,
  WalletIconName,
  WalletType,
} from '../types/transaction'

export const TX_PAGE_SIZE = 1000
export const BATCH_CHUNK_SIZE = 500

export interface FinanceState {
  wallets: Wallet[]
  transactions: Transaction[]
  monthlyBudget: number
  categoryBudgets: Record<string, number>
  categories: CategoryMeta[]
  recurringItems: RecurringItem[]
  savingsGoals: SavingsGoal[]
  debts: DebtItem[]
}

export function createEmptyFinanceState(): FinanceState {
  return {
    wallets: DEFAULT_WALLETS.map((w) => ({ ...w })),
    transactions: [],
    monthlyBudget: DEFAULT_MONTHLY_BUDGET,
    categoryBudgets: { ...DEFAULT_CATEGORY_BUDGETS },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    recurringItems: [],
    savingsGoals: [],
    debts: [],
  }
}

// --- Row Mappers (DB snake_case <-> App camelCase) ---

export interface WalletRow {
  id: string
  user_id: string
  name: string
  type: WalletType
  initial_balance: number
  color: string
  icon: WalletIconName
  is_default: boolean
}

export interface CategoryRow {
  id: string
  user_id: string
  label: string
  type: CategoryTransactionType
  color: string
  icon: IconName
  is_custom: boolean
}

export interface TransactionRow {
  id: string
  user_id: string
  title: string
  amount: number
  type: TransactionType
  category_id: string
  wallet_id: string | null
  to_wallet_id: string | null
  date: string
  note: string | null
}

export interface RecurringRow {
  id: string
  user_id: string
  title: string
  amount: number
  type: CategoryTransactionType
  category_id: string
  wallet_id: string | null
  day_of_month: number
  note: string | null
  active: boolean
}

export interface SavingsGoalRow {
  id: string
  user_id: string
  title: string
  target_amount: number
  saved_amount: number
  color: string
  deadline: string | null
}

export interface DebtRow {
  id: string
  user_id: string
  type: DebtType
  person_name: string
  amount: number
  paid_amount: number
  wallet_id: string | null
  due_date: string | null
  note: string | null
  status: DebtStatus
  created_at?: string
}

export interface UserSettingsRow {
  user_id: string
  monthly_budget: number
  category_budgets: Record<string, number>
  migrated_from_snapshot: boolean
  updated_at?: string
}

export const toWallet = (r: WalletRow): Wallet => ({
  id: r.id,
  name: r.name,
  type: r.type,
  initialBalance: Number(r.initial_balance) || 0,
  color: r.color,
  icon: r.icon,
  isDefault: r.is_default,
})

const toWalletRow = (userId: string, w: Wallet): WalletRow => ({
  id: w.id,
  user_id: userId,
  name: w.name,
  type: w.type,
  initial_balance: Math.round(Number(w.initialBalance) || 0),
  color: w.color,
  icon: w.icon,
  is_default: Boolean(w.isDefault),
})

export const toCategory = (r: CategoryRow): CategoryMeta => ({
  id: r.id,
  label: r.label,
  type: r.type,
  color: r.color,
  icon: r.icon,
  isCustom: r.is_custom,
})

const toCategoryRow = (userId: string, c: CategoryMeta): CategoryRow => ({
  id: c.id,
  user_id: userId,
  label: c.label,
  type: c.type,
  color: c.color,
  icon: c.icon,
  is_custom: Boolean(c.isCustom),
})

export const toTransaction = (r: TransactionRow): Transaction => ({
  id: r.id,
  title: r.title,
  amount: Number(r.amount) || 0,
  type: r.type,
  category: r.category_id,
  walletId: r.wallet_id ?? undefined,
  toWalletId: r.to_wallet_id ?? undefined,
  date: r.date,
  note: r.note ?? undefined,
})

const toTransactionRow = (userId: string, tx: Transaction): TransactionRow => ({
  id: tx.id,
  user_id: userId,
  title: tx.title,
  amount: Math.max(1, Math.round(Number(tx.amount) || 1)),
  type: tx.type,
  category_id: tx.category || 'other',
  wallet_id: tx.walletId ?? null,
  to_wallet_id: tx.type === 'transfer' ? (tx.toWalletId ?? null) : null,
  date: tx.date,
  note: tx.note ?? null,
})

export const toRecurring = (r: RecurringRow): RecurringItem => ({
  id: r.id,
  title: r.title,
  amount: Number(r.amount) || 0,
  type: r.type,
  category: r.category_id,
  walletId: r.wallet_id ?? undefined,
  dayOfMonth: Number(r.day_of_month) || 1,
  note: r.note ?? undefined,
  active: r.active,
})

const toRecurringRow = (userId: string, item: RecurringItem): RecurringRow => ({
  id: item.id,
  user_id: userId,
  title: item.title,
  amount: Math.max(1, Math.round(Number(item.amount) || 1)),
  type: item.type,
  category_id: item.category || 'other',
  wallet_id: item.walletId ?? null,
  day_of_month: Math.min(28, Math.max(1, Math.round(Number(item.dayOfMonth) || 1))),
  note: item.note ?? null,
  active: Boolean(item.active),
})

export const toGoal = (r: SavingsGoalRow): SavingsGoal => ({
  id: r.id,
  title: r.title,
  targetAmount: Number(r.target_amount) || 0,
  savedAmount: Number(r.saved_amount) || 0,
  color: r.color,
  deadline: r.deadline ?? undefined,
})

const toGoalRow = (userId: string, g: SavingsGoal): SavingsGoalRow => ({
  id: g.id,
  user_id: userId,
  title: g.title,
  target_amount: Math.max(1, Math.round(Number(g.targetAmount) || 1)),
  saved_amount: Math.max(0, Math.round(Number(g.savedAmount) || 0)),
  color: g.color,
  deadline: g.deadline ?? null,
})

export const toDebt = (r: DebtRow): DebtItem => ({
  id: r.id,
  type: r.type,
  personName: r.person_name,
  amount: Number(r.amount) || 0,
  paidAmount: Number(r.paid_amount) || 0,
  walletId: r.wallet_id ?? undefined,
  dueDate: r.due_date ?? undefined,
  note: r.note ?? undefined,
  status: r.status,
  createdAt: r.created_at,
})

const toDebtRow = (userId: string, d: DebtItem): DebtRow => {
  const safeAmount = Math.max(1, Math.round(Number(d.amount) || 1))
  const safePaid = Math.min(safeAmount, Math.max(0, Math.round(Number(d.paidAmount) || 0)))
  return {
    id: d.id,
    user_id: userId,
    type: d.type,
    person_name: d.personName,
    amount: safeAmount,
    paid_amount: safePaid,
    wallet_id: d.walletId ?? null,
    due_date: d.dueDate ?? null,
    note: d.note ?? null,
    status: d.status,
  }
}

export function chunkArray<T>(items: T[], chunkSize = BATCH_CHUNK_SIZE): T[][] {
  if (items.length === 0) return []
  const size = Math.max(1, chunkSize)
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size))
  }
  return chunks
}

/**
 * Merges a deleted wallet's ledger into fallbackWalletId while preserving
 * double-entry balance invariants (removes collapsed self-transfers between the two).
 */
export function reassignWalletInState(
  state: FinanceState,
  deletedWalletId: string,
  fallbackWalletId: string,
): FinanceState {
  const nextTransactions: Transaction[] = []
  for (const tx of state.transactions) {
    if (
      tx.type === 'transfer' &&
      ((tx.walletId === deletedWalletId && tx.toWalletId === fallbackWalletId) ||
        (tx.walletId === fallbackWalletId && tx.toWalletId === deletedWalletId))
    ) {
      // Internal transfer between the two merged wallets cancels out
      continue
    }
    nextTransactions.push({
      ...tx,
      walletId: tx.walletId === deletedWalletId ? fallbackWalletId : tx.walletId,
      toWalletId: tx.toWalletId === deletedWalletId ? fallbackWalletId : tx.toWalletId,
    })
  }

  return {
    ...state,
    wallets: state.wallets.filter((w) => w.id !== deletedWalletId),
    transactions: nextTransactions,
    recurringItems: state.recurringItems.map((r) =>
      r.walletId === deletedWalletId ? { ...r, walletId: fallbackWalletId } : r,
    ),
    debts: state.debts.map((d) =>
      d.walletId === deletedWalletId ? { ...d, walletId: fallbackWalletId } : d,
    ),
  }
}

function isMissingTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false
  return err.code === 'PGRST205' || Boolean(err.message?.includes('schema cache'))
}

function isMissingRpcError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false
  return (
    err.code === 'PGRST202' ||
    err.code === '42883' ||
    Boolean(err.message?.includes('Could not find the function'))
  )
}

function formatDbError(err: { code?: string; message: string }): string {
  if (isMissingTableError(err)) {
    if (err.message.includes('debts')) {
      return 'Chưa tạo bảng Sổ nợ trên Supabase. Hãy chạy file supabase/schema_v3_debts_realtime.sql trong SQL Editor.'
    }
    return 'Chưa chạy SQL chuẩn hóa trên Supabase. Hãy chạy file supabase/schema_v2_normalized.sql trong SQL Editor.'
  }
  return err.message
}

/**
 * Paginates through all user transactions using a deterministic secondary sort (`id desc`)
 * to prevent Supabase PostgREST's default 1,000-row silent truncation cap.
 */
export async function fetchAllUserTransactions(
  client: SupabaseClient,
  userId: string,
  pageSize = TX_PAGE_SIZE,
): Promise<{ data: TransactionRow[]; error: { code?: string; message: string } | null }> {
  const allRows: TransactionRow[] = []
  let offset = 0

  while (true) {
    const { data, error } = await client
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + pageSize - 1)

    if (error) {
      return { data: [], error }
    }

    const batch = (data as TransactionRow[] | null) ?? []
    allRows.push(...batch)

    if (batch.length < pageSize) {
      break
    }
    offset += pageSize
  }

  return { data: allRows, error: null }
}

// --- Load & Auto-Migration ---

export async function loadOrMigrateFinance(
  client: SupabaseClient,
  userId: string,
): Promise<{ state: FinanceState; updatedAt: string | null; migrated: boolean }> {
  const [settingsRes, walletsRes, categoriesRes, txRes, recRes, goalsRes, debtsRes] =
    await Promise.all([
      client.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
      client.from('wallets').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      client.from('categories').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      fetchAllUserTransactions(client, userId),
      client.from('recurring_items').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      client.from('savings_goals').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      client.from('debts').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    ])

  const firstErr =
    settingsRes.error ??
    walletsRes.error ??
    categoriesRes.error ??
    txRes.error ??
    recRes.error ??
    goalsRes.error

  if (firstErr) {
    throw new Error(formatDbError(firstErr))
  }

  // Gracefully allow dashboard to load even before schema_v3_debts_realtime.sql is run
  const debts =
    debtsRes.error && isMissingTableError(debtsRes.error)
      ? []
      : ((debtsRes.data as DebtRow[] | null) ?? []).map(toDebt)

  const settings = settingsRes.data as UserSettingsRow | null
  if (settings) {
    const wallets = ((walletsRes.data as WalletRow[] | null) ?? []).map(toWallet)
    const categories = ((categoriesRes.data as CategoryRow[] | null) ?? []).map(toCategory)
    const transactions = txRes.data.map(toTransaction)
    const recurringItems = ((recRes.data as RecurringRow[] | null) ?? []).map(toRecurring)
    const savingsGoals = ((goalsRes.data as SavingsGoalRow[] | null) ?? []).map(toGoal)

    // Ensure at least default wallets & categories exist
    const ensuredWallets = wallets.length > 0 ? wallets : DEFAULT_WALLETS.map((w) => ({ ...w }))
    const ensuredCategories =
      categories.length > 0 ? categories : DEFAULT_CATEGORIES.map((c) => ({ ...c }))

    return {
      state: {
        wallets: ensuredWallets,
        categories: ensuredCategories,
        transactions,
        recurringItems,
        savingsGoals,
        debts,
        monthlyBudget: Number(settings.monthly_budget) || DEFAULT_MONTHLY_BUDGET,
        categoryBudgets:
          settings.category_budgets && Object.keys(settings.category_budgets).length > 0
            ? settings.category_budgets
            : { ...DEFAULT_CATEGORY_BUDGETS },
      },
      updatedAt: settings.updated_at ?? null,
      migrated: false,
    }
  }

  // First time on v2 normalized schema: check legacy user_finance_snapshots
  const legacyRes = await client
    .from('user_finance_snapshots')
    .select('payload')
    .eq('user_id', userId)
    .maybeSingle()

  const legacyPayload = legacyRes.data?.payload as Partial<AppBackupData> | undefined
  const base = createEmptyFinanceState()
  const defaultWalletId = getDefaultWalletId(base.wallets)

  let initialState: FinanceState
  let migrated = false

  if (legacyPayload) {
    migrated = true
    const wallets =
      Array.isArray(legacyPayload.wallets) && legacyPayload.wallets.length > 0
        ? legacyPayload.wallets
        : base.wallets
    const fallbackWalletId = getDefaultWalletId(wallets)
    const transactions = Array.isArray(legacyPayload.transactions)
      ? legacyPayload.transactions.map((tx) => ({
          ...tx,
          walletId: tx.walletId ?? fallbackWalletId,
        }))
      : []

    initialState = {
      wallets,
      transactions,
      monthlyBudget:
        typeof legacyPayload.monthlyBudget === 'number' && legacyPayload.monthlyBudget > 0
          ? legacyPayload.monthlyBudget
          : base.monthlyBudget,
      categoryBudgets:
        legacyPayload.categoryBudgets && Object.keys(legacyPayload.categoryBudgets).length > 0
          ? legacyPayload.categoryBudgets
          : base.categoryBudgets,
      categories:
        Array.isArray(legacyPayload.categories) && legacyPayload.categories.length > 0
          ? legacyPayload.categories
          : base.categories,
      recurringItems: Array.isArray(legacyPayload.recurringItems)
        ? legacyPayload.recurringItems.map((r) => ({
            ...r,
            walletId: r.walletId ?? fallbackWalletId,
          }))
        : [],
      savingsGoals: Array.isArray(legacyPayload.savingsGoals)
        ? legacyPayload.savingsGoals
        : [],
      debts: Array.isArray(legacyPayload.debts) ? legacyPayload.debts : [],
    }
  } else {
    initialState = {
      ...base,
      wallets: base.wallets.map((w) => ({
        ...w,
        initialBalance: w.id === defaultWalletId ? 0 : 0,
      })),
    }
  }

  await replaceAllUserData(client, userId, initialState, migrated)
  return {
    state: initialState,
    updatedAt: new Date().toISOString(),
    migrated,
  }
}

// --- Row-Level CRUD Operations ---

export async function upsertTransaction(
  client: SupabaseClient,
  userId: string,
  tx: Transaction,
) {
  const { error } = await client
    .from('transactions')
    .upsert(toTransactionRow(userId, tx), { onConflict: 'user_id,id' })
  if (error) throw new Error(formatDbError(error))
}

export async function upsertTransactionsBatch(
  client: SupabaseClient,
  userId: string,
  list: Transaction[],
) {
  if (list.length === 0) return
  const chunks = chunkArray(
    list.map((tx) => toTransactionRow(userId, tx)),
    BATCH_CHUNK_SIZE,
  )
  for (const chunk of chunks) {
    const { error } = await client
      .from('transactions')
      .upsert(chunk, { onConflict: 'user_id,id' })
    if (error) throw new Error(formatDbError(error))
  }
}

export async function deleteTransactionById(
  client: SupabaseClient,
  userId: string,
  id: string,
) {
  const { error } = await client
    .from('transactions')
    .delete()
    .eq('user_id', userId)
    .eq('id', id)
  if (error) throw new Error(formatDbError(error))
}

export async function clearUserTransactions(client: SupabaseClient, userId: string) {
  const { error } = await client.from('transactions').delete().eq('user_id', userId)
  if (error) throw new Error(formatDbError(error))
}

export async function upsertWallet(
  client: SupabaseClient,
  userId: string,
  wallet: Wallet,
) {
  const { error } = await client
    .from('wallets')
    .upsert(toWalletRow(userId, wallet), { onConflict: 'user_id,id' })
  if (error) throw new Error(formatDbError(error))
}

export async function deleteWalletById(
  client: SupabaseClient,
  userId: string,
  walletId: string,
  fallbackWalletId: string,
) {
  // Prefer atomic PostgreSQL RPC (schema_v4_optimizations.sql)
  const { error: rpcErr } = await client.rpc('delete_wallet_safe', {
    p_wallet_id: walletId,
    p_fallback_wallet_id: fallbackWalletId,
  })
  if (!rpcErr) return
  if (!isMissingRpcError(rpcErr)) {
    throw new Error(formatDbError(rpcErr))
  }

  // Fallback when schema_v4_optimizations.sql has not been applied yet:
  // 1. Delete collapsed internal transfers between deleted wallet and fallback wallet
  const { error: delTransferA } = await client
    .from('transactions')
    .delete()
    .eq('user_id', userId)
    .eq('type', 'transfer')
    .eq('wallet_id', walletId)
    .eq('to_wallet_id', fallbackWalletId)
  if (delTransferA) throw new Error(formatDbError(delTransferA))

  const { error: delTransferB } = await client
    .from('transactions')
    .delete()
    .eq('user_id', userId)
    .eq('type', 'transfer')
    .eq('wallet_id', fallbackWalletId)
    .eq('to_wallet_id', walletId)
  if (delTransferB) throw new Error(formatDbError(delTransferB))

  // 2. Reassign remaining transactions, recurring items, and debts
  const { error: updateErr } = await client
    .from('transactions')
    .update({ wallet_id: fallbackWalletId })
    .eq('user_id', userId)
    .eq('wallet_id', walletId)
  if (updateErr) throw new Error(formatDbError(updateErr))

  const { error: updateToErr } = await client
    .from('transactions')
    .update({ to_wallet_id: fallbackWalletId })
    .eq('user_id', userId)
    .eq('to_wallet_id', walletId)
  if (updateToErr) throw new Error(formatDbError(updateToErr))

  const { error: updateRecErr } = await client
    .from('recurring_items')
    .update({ wallet_id: fallbackWalletId })
    .eq('user_id', userId)
    .eq('wallet_id', walletId)
  if (updateRecErr) throw new Error(formatDbError(updateRecErr))

  const { error: updateDebtErr } = await client
    .from('debts')
    .update({ wallet_id: fallbackWalletId })
    .eq('user_id', userId)
    .eq('wallet_id', walletId)
  if (updateDebtErr && !isMissingTableError(updateDebtErr)) {
    throw new Error(formatDbError(updateDebtErr))
  }

  // 3. Delete wallet row
  const { error } = await client
    .from('wallets')
    .delete()
    .eq('user_id', userId)
    .eq('id', walletId)
  if (error) throw new Error(formatDbError(error))
}

export async function upsertCategory(
  client: SupabaseClient,
  userId: string,
  category: CategoryMeta,
) {
  const { error } = await client
    .from('categories')
    .upsert(toCategoryRow(userId, category), { onConflict: 'user_id,id' })
  if (error) throw new Error(formatDbError(error))
}

export async function deleteCategoryById(
  client: SupabaseClient,
  userId: string,
  categoryId: CategoryId,
) {
  const { error: rpcErr } = await client.rpc('delete_category_safe', {
    p_category_id: categoryId,
    p_fallback_category_id: 'other',
  })
  if (!rpcErr) return
  if (!isMissingRpcError(rpcErr)) {
    throw new Error(formatDbError(rpcErr))
  }

  const { error: reassignErr } = await client
    .from('transactions')
    .update({ category_id: 'other' })
    .eq('user_id', userId)
    .eq('category_id', categoryId)
  if (reassignErr) throw new Error(formatDbError(reassignErr))

  const { error: reassignRecErr } = await client
    .from('recurring_items')
    .update({ category_id: 'other' })
    .eq('user_id', userId)
    .eq('category_id', categoryId)
  if (reassignRecErr) throw new Error(formatDbError(reassignRecErr))

  const { error } = await client
    .from('categories')
    .delete()
    .eq('user_id', userId)
    .eq('id', categoryId)
  if (error) throw new Error(formatDbError(error))
}

export async function upsertRecurringItem(
  client: SupabaseClient,
  userId: string,
  item: RecurringItem,
) {
  const { error } = await client
    .from('recurring_items')
    .upsert(toRecurringRow(userId, item), { onConflict: 'user_id,id' })
  if (error) throw new Error(formatDbError(error))
}

export async function deleteRecurringById(
  client: SupabaseClient,
  userId: string,
  id: string,
) {
  const { error } = await client
    .from('recurring_items')
    .delete()
    .eq('user_id', userId)
    .eq('id', id)
  if (error) throw new Error(formatDbError(error))
}

export async function upsertSavingsGoal(
  client: SupabaseClient,
  userId: string,
  goal: SavingsGoal,
) {
  const { error } = await client
    .from('savings_goals')
    .upsert(toGoalRow(userId, goal), { onConflict: 'user_id,id' })
  if (error) throw new Error(formatDbError(error))
}

export async function deleteSavingsGoalById(
  client: SupabaseClient,
  userId: string,
  id: string,
) {
  const { error } = await client
    .from('savings_goals')
    .delete()
    .eq('user_id', userId)
    .eq('id', id)
  if (error) throw new Error(formatDbError(error))
}

export async function upsertDebt(
  client: SupabaseClient,
  userId: string,
  debt: DebtItem,
) {
  const { error } = await client
    .from('debts')
    .upsert(toDebtRow(userId, debt), { onConflict: 'user_id,id' })
  if (error) throw new Error(formatDbError(error))
}

export async function deleteDebtById(
  client: SupabaseClient,
  userId: string,
  id: string,
) {
  const { error } = await client
    .from('debts')
    .delete()
    .eq('user_id', userId)
    .eq('id', id)
  if (error) throw new Error(formatDbError(error))
}

export async function upsertUserSettings(
  client: SupabaseClient,
  userId: string,
  monthlyBudget: number,
  categoryBudgets: Record<string, number>,
  migratedFromSnapshot = false,
) {
  const { error } = await client.from('user_settings').upsert(
    {
      user_id: userId,
      monthly_budget: Math.round(monthlyBudget),
      category_budgets: categoryBudgets,
      migrated_from_snapshot: migratedFromSnapshot,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )
  if (error) throw new Error(formatDbError(error))
}

async function pruneStaleRowsById(
  client: SupabaseClient,
  table: string,
  userId: string,
  keepIds: Set<string>,
  ignoreMissingTable = false,
) {
  if (keepIds.size === 0) {
    const { error } = await client.from(table).delete().eq('user_id', userId)
    if (error && !(ignoreMissingTable && isMissingTableError(error))) {
      throw new Error(formatDbError(error))
    }
    return
  }

  const { data, error: selectErr } = await client
    .from(table)
    .select('id')
    .eq('user_id', userId)

  if (selectErr) {
    if (ignoreMissingTable && isMissingTableError(selectErr)) return
    throw new Error(formatDbError(selectErr))
  }

  const staleIds = ((data as Array<{ id: string }> | null) ?? [])
    .map((r) => r.id)
    .filter((id) => !keepIds.has(id))

  for (const idChunk of chunkArray(staleIds, BATCH_CHUNK_SIZE)) {
    const { error: delErr } = await client
      .from(table)
      .delete()
      .eq('user_id', userId)
      .in('id', idChunk)
    if (delErr && !(ignoreMissingTable && isMissingTableError(delErr))) {
      throw new Error(formatDbError(delErr))
    }
  }
}

export async function replaceAllUserData(
  client: SupabaseClient,
  userId: string,
  nextState: FinanceState,
  migratedFromSnapshot = false,
) {
  const walletRows = nextState.wallets.map((w) => toWalletRow(userId, w))
  const categoryRows = nextState.categories.map((c) => toCategoryRow(userId, c))
  const txRows = nextState.transactions.map((t) => toTransactionRow(userId, t))
  const recurringRows = nextState.recurringItems.map((r) => toRecurringRow(userId, r))
  const goalRows = nextState.savingsGoals.map((g) => toGoalRow(userId, g))
  const debtRows = nextState.debts.map((d) => toDebtRow(userId, d))

  // 1. Primary path: single atomic PostgreSQL RPC (ACID — rolls back completely on any failure)
  const { error: rpcErr } = await client.rpc('replace_all_finance_data', {
    p_payload: {
      monthly_budget: Math.round(nextState.monthlyBudget),
      category_budgets: nextState.categoryBudgets,
      wallets: walletRows,
      categories: categoryRows,
      transactions: txRows,
      recurring_items: recurringRows,
      savings_goals: goalRows,
      debts: debtRows,
    },
    p_migrated: migratedFromSnapshot,
  })

  if (!rpcErr) {
    return
  }

  if (!isMissingRpcError(rpcErr)) {
    throw new Error(formatDbError(rpcErr))
  }

  // 2. Safe non-destructive fallback (before schema_v4_optimizations.sql is run):
  // Upsert all incoming data FIRST so a network failure or constraint error NEVER wipes existing data,
  // and ONLY prune stale rows after all upserts succeed.
  const upsertOps: PromiseLike<{ error: { code?: string; message: string } | null }>[] = [
    client.from('user_settings').upsert(
      {
        user_id: userId,
        monthly_budget: Math.round(nextState.monthlyBudget),
        category_budgets: nextState.categoryBudgets,
        migrated_from_snapshot: migratedFromSnapshot,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    ),
  ]

  if (walletRows.length > 0) {
    upsertOps.push(
      client.from('wallets').upsert(walletRows, { onConflict: 'user_id,id' }),
    )
  }
  if (categoryRows.length > 0) {
    upsertOps.push(
      client.from('categories').upsert(categoryRows, { onConflict: 'user_id,id' }),
    )
  }
  for (const txChunk of chunkArray(txRows, BATCH_CHUNK_SIZE)) {
    upsertOps.push(
      client.from('transactions').upsert(txChunk, { onConflict: 'user_id,id' }),
    )
  }
  if (recurringRows.length > 0) {
    upsertOps.push(
      client.from('recurring_items').upsert(recurringRows, { onConflict: 'user_id,id' }),
    )
  }
  if (goalRows.length > 0) {
    upsertOps.push(
      client.from('savings_goals').upsert(goalRows, { onConflict: 'user_id,id' }),
    )
  }

  const upsertResults = await Promise.all(upsertOps)
  const failedUpsert = upsertResults.find((r) => r.error)
  if (failedUpsert?.error) {
    throw new Error(formatDbError(failedUpsert.error))
  }

  if (debtRows.length > 0) {
    const { error: debtErr } = await client
      .from('debts')
      .upsert(debtRows, { onConflict: 'user_id,id' })
    if (debtErr && !isMissingTableError(debtErr)) {
      throw new Error(formatDbError(debtErr))
    }
  }

  // All upserts succeeded — now safely prune stale IDs that are no longer in nextState
  await Promise.all([
    pruneStaleRowsById(client, 'transactions', userId, new Set(txRows.map((r) => r.id))),
    pruneStaleRowsById(client, 'wallets', userId, new Set(walletRows.map((r) => r.id))),
    pruneStaleRowsById(client, 'categories', userId, new Set(categoryRows.map((r) => r.id))),
    pruneStaleRowsById(
      client,
      'recurring_items',
      userId,
      new Set(recurringRows.map((r) => r.id)),
    ),
    pruneStaleRowsById(client, 'savings_goals', userId, new Set(goalRows.map((r) => r.id))),
    pruneStaleRowsById(client, 'debts', userId, new Set(debtRows.map((r) => r.id)), true),
  ])
}
