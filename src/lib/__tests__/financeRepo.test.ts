import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { applyRealtimePayload } from '../../hooks/useSupabaseFinance'
import { computeWalletBalances } from '../../utils/finance'
import {
  chunkArray,
  createEmptyFinanceState,
  fetchAllUserTransactions,
  reassignWalletInState,
  replaceAllUserData,
  type TransactionRow,
} from '../financeRepo'

describe('financeRepo optimizations & data integrity', () => {
  it('chunks large arrays accurately for PostgREST batch limits', () => {
    const items = Array.from({ length: 1205 }, (_, i) => i)
    const chunks = chunkArray(items, 500)
    expect(chunks).toHaveLength(3)
    expect(chunks[0]).toHaveLength(500)
    expect(chunks[1]).toHaveLength(500)
    expect(chunks[2]).toHaveLength(205)
  })

  it('paginates fetchAllUserTransactions past the 1,000-row Supabase cap', async () => {
    const totalRows = 2_350
    const allServerRows: TransactionRow[] = Array.from({ length: totalRows }, (_, i) => ({
      id: `tx-${i + 1}`,
      user_id: 'u-1',
      title: `Giao dịch ${i + 1}`,
      amount: 50_000,
      type: 'expense',
      category_id: 'food',
      wallet_id: 'w-cash',
      to_wallet_id: null,
      date: '2026-12-16',
      note: null,
    }))

    const rangeMock = vi.fn(async (from: number, to: number) => ({
      data: allServerRows.slice(from, to + 1),
      error: null,
    }))

    const mockClient = {
      from: () => ({
        select: () => ({
          eq: () => ({
            order: () => ({
              order: () => ({
                range: rangeMock,
              }),
            }),
          }),
        }),
      }),
    } as unknown as SupabaseClient

    const res = await fetchAllUserTransactions(mockClient, 'u-1', 1000)
    expect(res.error).toBeNull()
    expect(res.data).toHaveLength(2_350)
    expect(rangeMock).toHaveBeenCalledTimes(3)
  })

  it('preserves double-entry wallet balance invariants when deleting and merging a wallet', () => {
    const base = createEmptyFinanceState()
    const wallets = [
      {
        id: 'w-bank',
        name: 'Ngân hàng',
        type: 'bank' as const,
        initialBalance: 1_000_000,
        color: '#2a6fd6',
        icon: 'landmark' as const,
        isDefault: true,
      },
      {
        id: 'w-momo',
        name: 'MoMo',
        type: 'ewallet' as const,
        initialBalance: 0,
        color: '#a32048',
        icon: 'smartphone' as const,
      },
    ]

    const state = {
      ...base,
      wallets,
      transactions: [
        {
          id: 'tx-transfer',
          title: 'Nạp MoMo',
          amount: 400_000,
          type: 'transfer' as const,
          category: 'other',
          walletId: 'w-bank',
          toWalletId: 'w-momo',
          date: '2026-12-10',
        },
        {
          id: 'tx-spend',
          title: 'Cà phê',
          amount: 100_000,
          type: 'expense' as const,
          category: 'food',
          walletId: 'w-momo',
          date: '2026-12-11',
        },
      ],
      recurringItems: [
        {
          id: 'rec-1',
          title: 'Spotify',
          amount: 59_000,
          type: 'expense' as const,
          category: 'entertainment',
          walletId: 'w-momo',
          dayOfMonth: 15,
          active: true,
        },
      ],
      debts: [
        {
          id: 'debt-1',
          type: 'lend' as const,
          personName: 'Nam',
          amount: 200_000,
          paidAmount: 0,
          walletId: 'w-momo',
          status: 'open' as const,
        },
      ],
    }

    // Before deleting w-momo: total net worth = 1,000,000 - 100,000 = 900,000
    expect(computeWalletBalances(state.wallets, state.transactions).totalNetWorth).toBe(
      900_000,
    )

    // Delete w-momo and merge its ledger into w-bank
    const merged = reassignWalletInState(state, 'w-momo', 'w-bank')
    expect(merged.wallets).toHaveLength(1)
    // Collapsed self-transfer between w-bank and w-momo is removed so 400k isn't double-subtracted
    expect(merged.transactions).toHaveLength(1)
    expect(merged.transactions[0].walletId).toBe('w-bank')
    expect(merged.recurringItems[0].walletId).toBe('w-bank')
    expect(merged.debts[0].walletId).toBe('w-bank')
    expect(
      computeWalletBalances(merged.wallets, merged.transactions).totalNetWorth,
    ).toBe(900_000)
  })

  it('uses single atomic RPC for replaceAllUserData when schema_v4 is installed', async () => {
    const rpcMock = vi.fn(async () => ({ error: null }))
    const fromMock = vi.fn()
    const mockClient = {
      rpc: rpcMock,
      from: fromMock,
    } as unknown as SupabaseClient

    const state = createEmptyFinanceState()
    await replaceAllUserData(mockClient, 'u-1', state, false)

    expect(rpcMock).toHaveBeenCalledTimes(1)
    expect(rpcMock).toHaveBeenCalledWith(
      'replace_all_finance_data',
      expect.objectContaining({ p_migrated: false }),
    )
    expect(fromMock).not.toHaveBeenCalled()
  })

  it('applies incremental Realtime INSERT, UPDATE, and DELETE payloads without full reload', () => {
    const initial = createEmptyFinanceState()

    const afterInsert = applyRealtimePayload(initial, 'transactions', {
      eventType: 'INSERT',
      new: {
        id: 'tx-rt-1',
        user_id: 'u-1',
        title: 'Phở bò',
        amount: 65_000,
        type: 'expense',
        category_id: 'food',
        wallet_id: 'w-cash',
        to_wallet_id: null,
        date: '2026-12-16',
        note: null,
      },
      old: {},
    })

    expect(afterInsert?.transactions).toHaveLength(1)
    expect(afterInsert?.transactions[0].amount).toBe(65_000)

    const afterUpdate = applyRealtimePayload(afterInsert!, 'transactions', {
      eventType: 'UPDATE',
      new: {
        id: 'tx-rt-1',
        user_id: 'u-1',
        title: 'Phở bò đặc biệt',
        amount: 85_000,
        type: 'expense',
        category_id: 'food',
        wallet_id: 'w-cash',
        to_wallet_id: null,
        date: '2026-12-16',
        note: null,
      },
      old: { id: 'tx-rt-1' },
    })

    expect(afterUpdate?.transactions).toHaveLength(1)
    expect(afterUpdate?.transactions[0].amount).toBe(85_000)

    const afterDelete = applyRealtimePayload(afterUpdate!, 'transactions', {
      eventType: 'DELETE',
      new: {},
      old: { id: 'tx-rt-1' },
    })
    expect(afterDelete?.transactions).toHaveLength(0)

    // DELETE without primary key signals null so hook triggers safe full fallback refresh
    const missingPkDelete = applyRealtimePayload(afterUpdate!, 'transactions', {
      eventType: 'DELETE',
      new: {},
      old: {},
    })
    expect(missingPkDelete).toBeNull()
  })
})
