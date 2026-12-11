import { describe, expect, it } from 'vitest'
import {
  formatAmountWithCommas,
  formatCompactCurrency,
  formatShortDate,
  sanitizeAmountDigits,
} from '../format'

describe('format utils', () => {
  it('formats compact VND currency cleanly', () => {
    expect(formatCompactCurrency(0)).toBe('0')
    expect(formatCompactCurrency(450_000)).toBe('450k')
    expect(formatCompactCurrency(12_000_000)).toBe('12tr')
    expect(formatCompactCurrency(8_650_000)).toBe('8,7tr')
  })

  it('formats ISO date string to dd/mm/yyyy', () => {
    expect(formatShortDate('2026-12-11')).toBe('11/12/2026')
    expect(formatShortDate('invalid')).toBe('invalid')
  })

  it('sanitizes digits and adds comma thousand separators', () => {
    expect(sanitizeAmountDigits('00146,000đ')).toBe('146000')
    expect(sanitizeAmountDigits('abc')).toBe('')
    expect(formatAmountWithCommas('146000')).toBe('146,000')
    expect(formatAmountWithCommas('18500000')).toBe('18,500,000')
    expect(formatAmountWithCommas('')).toBe('')
  })
})
