import { describe, expect, it } from 'vitest'
import { DEFAULT_CATEGORIES, DEFAULT_WALLETS } from '../../data/mockData'
import { parseQuickAddVietnamese } from '../quickAddParser'

const REF_DATE = new Date(2026, 11, 13) // 2026-12-13

describe('parseQuickAddVietnamese', () => {
  it('parses expense with k unit, food category, and ewallet', () => {
    const res = parseQuickAddVietnamese(
      'cà phê highlands 65k momo',
      DEFAULT_CATEGORIES,
      DEFAULT_WALLETS,
      REF_DATE,
    )
    expect(res.type).toBe('expense')
    expect(res.amount).toBe(65_000)
    expect(res.category).toBe('food')
    expect(res.walletId).toBe('wallet-momo')
    expect(res.date).toBe('2026-12-13')
    expect(res.confidence).toBe('high')
  })

  it('parses income with triệu/tr unit and yesterday date', () => {
    const res = parseQuickAddVietnamese(
      'lương 20,5tr ngân hàng hôm qua',
      DEFAULT_CATEGORIES,
      DEFAULT_WALLETS,
      REF_DATE,
    )
    expect(res.type).toBe('income')
    expect(res.amount).toBe(20_500_000)
    expect(res.category).toBe('salary')
    expect(res.walletId).toBe('wallet-bank')
    expect(res.date).toBe('2026-12-12')
  })

  it('parses internal transfer between two wallets', () => {
    const res = parseQuickAddVietnamese(
      'chuyển 2tr từ ngân hàng sang momo',
      DEFAULT_CATEGORIES,
      DEFAULT_WALLETS,
      REF_DATE,
    )
    expect(res.type).toBe('transfer')
    expect(res.amount).toBe(2_000_000)
    expect(res.walletId).toBe('wallet-bank')
    expect(res.toWalletId).toBe('wallet-momo')
  })

  it('parses explicit dd/mm date and plain VND number', () => {
    const res = parseQuickAddVietnamese(
      'đổ xăng 120000 tiền mặt 05/12',
      DEFAULT_CATEGORIES,
      DEFAULT_WALLETS,
      REF_DATE,
    )
    expect(res.type).toBe('expense')
    expect(res.amount).toBe(120_000)
    expect(res.category).toBe('transport')
    expect(res.walletId).toBe('wallet-cash')
    expect(res.date).toBe('2026-12-05')
  })
})
