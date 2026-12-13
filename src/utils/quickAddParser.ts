import { getDefaultWalletId } from '../data/mockData'
import type {
  CategoryId,
  CategoryMeta,
  TransactionType,
  Wallet,
} from '../types/transaction'

export interface ParsedQuickAdd {
  raw: string
  title: string
  amount: number | null
  type: TransactionType
  category: CategoryId
  walletId: string
  toWalletId?: string
  date: string // YYYY-MM-DD
  confidence: 'high' | 'medium' | 'low'
}

export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
}

function formatIsoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const INCOME_KEYWORDS = [
  'luong',
  'thuong',
  'freelance',
  'du an',
  'hoan tien',
  'nhan tien',
  'ban hang',
  'lai suat',
  'co tuc',
  'thu nhap',
  'bonus',
  'salary',
]

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  food: [
    'an',
    'com',
    'pho',
    'bun',
    'tra sua',
    'ca phe',
    'cafe',
    'coffee',
    'highlands',
    'starbucks',
    'sieu thi',
    'bach hoa',
    'do an',
    'nhau',
    'lau',
    'nuong',
    'banh mi',
    'an sang',
    'an trua',
    'an toi',
    'grabfood',
    'shopeefood',
  ],
  housing: [
    'tien nha',
    'thue nha',
    'dien',
    'nuoc',
    'internet',
    'wifi',
    'quan ly',
    'chung cu',
    'phong tro',
    'gas',
  ],
  transport: [
    'xang',
    'gui xe',
    'grab',
    'be',
    'xanh sm',
    'taxi',
    've xe',
    've tau',
    'may bay',
    'sua xe',
    'rua xe',
    'cau duong',
  ],
  shopping: [
    'mua',
    'shopee',
    'lazada',
    'tiki',
    'quan ao',
    'giay',
    'tui',
    'ban phim',
    'chuot',
    'dien thoai',
    'my pham',
    'do dung',
  ],
  health: [
    'thuoc',
    'kham',
    'benh vien',
    'nha khoa',
    'rang',
    'gym',
    'the duc',
    'vitamin',
    'bao hiem',
  ],
  entertainment: [
    'phim',
    'cgv',
    'lotte',
    'netflix',
    'spotify',
    'game',
    'karaoke',
    'du lich',
    've',
    'concert',
  ],
  salary: ['luong', 'thuong', 'bonus', 'salary'],
  freelance: ['freelance', 'du an', 'design', 'thiet ke', 'code', 'khach hang'],
}

const WALLET_SYNONYMS: Record<string, string[]> = {
  bank: ['ngan hang', 'bank', 'vcb', 'vietcombank', 'mb', 'mbbank', 'tcb', 'techcombank', 'acb', 'bidv', 'tpbank', 'vpbank', 'ck', 'chuyen khoan'],
  cash: ['tien mat', 'cash', 'vi mat', 'tm'],
  ewallet: ['momo', 'zalopay', 'vnpay', 'shopeepay', 'vi dien tu'],
  credit: ['the tin dung', 'credit', 'visa', 'mastercard', 'the'],
}

function parseAmount(text: string): { amount: number | null; matchedText: string | null } {
  // Match patterns like: 1.5tr, 2,5 triệu, 55k, 150 nghìn, 150.000đ, 200000
  const unitRegex =
    /(?:^|\s)(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(tr|trieu|m|k|nghin|ngan|d|đ|vnd)?(?=\s|$|[.,!?])/gi

  let best: { amount: number; matchedText: string; priority: number } | null = null

  for (const match of text.matchAll(unitRegex)) {
    const rawNum = match[1]
    const rawUnit = match[2] ? stripVietnameseDiacritics(match[2]) : ''
    const fullMatch = match[0].trim()

    // Skip date-like fragments e.g. 12/12
    const idx = match.index ?? 0
    const nextChar = text[idx + match[0].length]
    const prevChar = idx > 0 ? text[idx - 1] : ''
    if (nextChar === '/' || prevChar === '/') continue

    let value: number
    let priority: number

    if (rawUnit === 'tr' || rawUnit === 'trieu' || rawUnit === 'm') {
      const normalized = rawNum.replace(',', '.')
      value = Math.round(Number(normalized) * 1_000_000)
      priority = 3
    } else if (rawUnit === 'k' || rawUnit === 'nghin' || rawUnit === 'ngan') {
      const normalized = rawNum.replace(',', '.')
      value = Math.round(Number(normalized) * 1_000)
      priority = 3
    } else {
      // Plain number or đ/vnd
      const cleaned = rawNum.replace(/[.,]/g, '')
      value = Number(cleaned)
      priority = rawUnit ? 3 : value >= 1_000 ? 2 : 0
    }

    if (!Number.isFinite(value) || value <= 0 || priority === 0) continue

    if (!best || priority > best.priority) {
      best = { amount: value, matchedText: fullMatch, priority }
    }
  }

  return best
    ? { amount: best.amount, matchedText: best.matchedText }
    : { amount: null, matchedText: null }
}

function parseDateFromText(
  text: string,
  referenceDate: Date,
): { date: string; matchedText: string | null } {
  const norm = stripVietnameseDiacritics(text)

  if (/\bhom kia\b/.test(norm)) {
    const d = new Date(referenceDate)
    d.setDate(d.getDate() - 2)
    return { date: formatIsoDate(d), matchedText: 'hôm kia' }
  }
  if (/\bhom qua\b/.test(norm)) {
    const d = new Date(referenceDate)
    d.setDate(d.getDate() - 1)
    return { date: formatIsoDate(d), matchedText: 'hôm qua' }
  }
  if (/\bhom nay\b/.test(norm)) {
    return { date: formatIsoDate(referenceDate), matchedText: 'hôm nay' }
  }

  const dmMatch = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/)
  if (dmMatch) {
    const day = Number(dmMatch[1])
    const month = Number(dmMatch[2])
    const year = dmMatch[3]
      ? dmMatch[3].length === 2
        ? 2000 + Number(dmMatch[3])
        : Number(dmMatch[3])
      : referenceDate.getFullYear()
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return {
        date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        matchedText: dmMatch[0],
      }
    }
  }

  return { date: formatIsoDate(referenceDate), matchedText: null }
}

function matchWalletInFragment(fragmentNorm: string, wallets: Wallet[]): Wallet | null {
  // 1. Direct match against user's wallet name
  for (const w of wallets) {
    const wNorm = stripVietnameseDiacritics(w.name)
    if (wNorm && fragmentNorm.includes(wNorm)) return w
    // Also check individual meaningful tokens in wallet name (e.g. "momo" in "Ví MoMo")
    const tokens = wNorm.split(/\s+/).filter((t) => t.length >= 3 && t !== 'vi' && t !== 'chinh')
    if (tokens.some((tok) => new RegExp(`\\b${tok}\\b`).test(fragmentNorm))) {
      return w
    }
  }

  // 2. Synonym match by wallet type
  for (const [wType, synonyms] of Object.entries(WALLET_SYNONYMS)) {
    if (synonyms.some((kw) => new RegExp(`\\b${kw}\\b`).test(fragmentNorm))) {
      const found = wallets.find((w) => w.type === wType)
      if (found) return found
    }
  }

  return null
}

function matchCategory(
  normText: string,
  type: TransactionType,
  categories: CategoryMeta[],
): CategoryId {
  if (type === 'transfer') return 'transfer'

  const pool = categories.filter((c) => c.type === type)
  // 1. Direct match against category label (supports custom categories!)
  for (const cat of pool) {
    const labelNorm = stripVietnameseDiacritics(cat.label)
    if (labelNorm && normText.includes(labelNorm)) return cat.id
  }

  // 2. Keyword dictionary match
  for (const cat of pool) {
    const keywords = CATEGORY_KEYWORDS[cat.id]
    if (!keywords) continue
    if (keywords.some((kw) => new RegExp(`\\b${kw}\\b`).test(normText))) {
      return cat.id
    }
  }

  return pool[0]?.id ?? (type === 'income' ? 'salary' : 'other')
}

export function parseQuickAddVietnamese(
  rawInput: string,
  categories: CategoryMeta[],
  wallets: Wallet[],
  referenceDate: Date = new Date(),
): ParsedQuickAdd {
  const raw = rawInput.trim()
  const norm = stripVietnameseDiacritics(raw)
  const defaultWalletId = getDefaultWalletId(wallets)

  const { amount, matchedText: amountToken } = parseAmount(raw)
  const { date, matchedText: dateToken } = parseDateFromText(raw, referenceDate)

  // Detect internal transfer: "chuyển 2tr từ ngân hàng sang momo"
  const isTransfer =
    /\bchuyen\b/.test(norm) &&
    (/\bsang\b|\bden\b|\bqua\b|\bvao\b|->|→/.test(norm)) &&
    wallets.length >= 2

  let type: TransactionType = 'expense'
  let walletId = defaultWalletId
  let toWalletId: string | undefined

  if (isTransfer) {
    type = 'transfer'
    const splitMatch = norm.split(/\bsang\b|\bden\b|\bqua\b|\bvao\b|->|→/)
    const leftPart = splitMatch[0] ?? ''
    const rightPart = splitMatch.slice(1).join(' ')

    const srcWallet = matchWalletInFragment(leftPart, wallets)
    const dstWallet = matchWalletInFragment(rightPart, wallets)

    walletId = srcWallet?.id ?? defaultWalletId
    toWalletId =
      dstWallet && dstWallet.id !== walletId
        ? dstWallet.id
        : wallets.find((w) => w.id !== walletId)?.id
  } else {
    if (INCOME_KEYWORDS.some((kw) => new RegExp(`\\b${kw}\\b`).test(norm))) {
      type = 'income'
    }
    const matchedWallet = matchWalletInFragment(norm, wallets)
    if (matchedWallet) {
      walletId = matchedWallet.id
    }
  }

  const category = matchCategory(norm, type, categories)

  // Build clean human-readable title
  let cleanTitle = raw
  if (amountToken) {
    cleanTitle = cleanTitle.replace(amountToken, ' ')
  }
  if (dateToken) {
    cleanTitle = cleanTitle.replace(new RegExp(dateToken, 'i'), ' ')
  }
  cleanTitle = cleanTitle.replace(/\s+/g, ' ').trim()

  if (type === 'transfer') {
    const srcName = wallets.find((w) => w.id === walletId)?.name ?? 'Ví nguồn'
    const dstName = wallets.find((w) => w.id === toWalletId)?.name ?? 'Ví nhận'
    cleanTitle = `Chuyển tiền: ${srcName} → ${dstName}`
  } else if (!cleanTitle) {
    const catLabel = categories.find((c) => c.id === category)?.label
    cleanTitle = catLabel ?? 'Giao dịch mới'
  } else {
    cleanTitle = cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1)
  }

  const confidence: ParsedQuickAdd['confidence'] =
    amount && amount > 0
      ? cleanTitle.length >= 2
        ? 'high'
        : 'medium'
      : 'low'

  return {
    raw,
    title: cleanTitle,
    amount,
    type,
    category,
    walletId,
    toWalletId,
    date,
    confidence,
  }
}
