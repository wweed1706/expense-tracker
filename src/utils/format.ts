export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatCompactCurrency(amount: number): string {
  if (Math.abs(amount) >= 1_000_000) {
    const millions = amount / 1_000_000
    return `${Number.isInteger(millions) ? millions : millions.toFixed(1).replace('.', ',')}tr`
  }
  if (Math.abs(amount) >= 1_000) {
    return `${Math.round(amount / 1_000)}k`
  }
  return `${amount}`
}

export function formatShortDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-')
  if (!year || !month || !day) return dateStr
  return `${day}/${month}/${year}`
}

export function sanitizeAmountDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 12)
  return digits.replace(/^0+(?=\d)/, '')
}

export function formatAmountWithCommas(rawDigits: string): string {
  const clean = sanitizeAmountDigits(rawDigits)
  if (!clean) return ''
  return clean.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}
