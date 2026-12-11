import type { CategoryId, CategoryMeta, Transaction } from '../types/transaction'

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  housing: {
    id: 'housing',
    label: 'Nhà cửa & Hóa đơn',
    type: 'expense',
    color: '#a32048',
    bgClass: 'bg-[#a32048]/12 dark:bg-[#d4486b]/20',
    textClass: 'text-[#8d1c3d] dark:text-[#f2a0ad]',
    barClass: 'bg-[#a32048] dark:bg-[#d4486b]',
  },
  food: {
    id: 'food',
    label: 'Ăn uống',
    type: 'expense',
    color: '#d79211',
    bgClass: 'bg-[#d79211]/14 dark:bg-[#e0a52f]/20',
    textClass: 'text-[#9e6506] dark:text-[#f5c763]',
    barClass: 'bg-[#d79211] dark:bg-[#e0a52f]',
  },
  shopping: {
    id: 'shopping',
    label: 'Mua sắm',
    type: 'expense',
    color: '#7047cf',
    bgClass: 'bg-[#7047cf]/12 dark:bg-[#9a79e6]/20',
    textClass: 'text-[#5b35b3] dark:text-[#c4b0f7]',
    barClass: 'bg-[#7047cf] dark:bg-[#9a79e6]',
  },
  transport: {
    id: 'transport',
    label: 'Di chuyển',
    type: 'expense',
    color: '#2a6fd6',
    bgClass: 'bg-[#2a6fd6]/12 dark:bg-[#4b85e8]/20',
    textClass: 'text-[#2159ad] dark:text-[#8eb5f5]',
    barClass: 'bg-[#2a6fd6] dark:bg-[#4b85e8]',
  },
  health: {
    id: 'health',
    label: 'Sức khỏe',
    type: 'expense',
    color: '#10997a',
    bgClass: 'bg-[#10997a]/12 dark:bg-[#17a886]/20',
    textClass: 'text-[#0c7a61] dark:text-[#5ed6ba]',
    barClass: 'bg-[#10997a] dark:bg-[#17a886]',
  },
  entertainment: {
    id: 'entertainment',
    label: 'Giải trí',
    type: 'expense',
    color: '#c04765',
    bgClass: 'bg-[#c04765]/14 dark:bg-[#de7089]/20',
    textClass: 'text-[#992d4a] dark:text-[#f09db0]',
    barClass: 'bg-[#c04765] dark:bg-[#de7089]',
  },
  salary: {
    id: 'salary',
    label: 'Lương',
    type: 'income',
    color: '#1f9355',
    bgClass: 'bg-[#1f9355]/14 dark:bg-[#34d399]/18',
    textClass: 'text-[#187644] dark:text-[#5eead4]',
    barClass: 'bg-[#1f9355] dark:bg-[#34d399]',
  },
  freelance: {
    id: 'freelance',
    label: 'Freelance',
    type: 'income',
    color: '#10997a',
    bgClass: 'bg-[#10997a]/14 dark:bg-[#17a886]/20',
    textClass: 'text-[#0c7a61] dark:text-[#5ed6ba]',
    barClass: 'bg-[#10997a] dark:bg-[#17a886]',
  },
  other: {
    id: 'other',
    label: 'Khác',
    type: 'expense',
    color: '#746166',
    bgClass: 'bg-[#746166]/14 dark:bg-white/10',
    textClass: 'text-[#5c4a4f] dark:text-[#ddc8ce]',
    barClass: 'bg-[#746166] dark:bg-[#9b878d]',
  },
}

export const MONTHLY_BUDGET = 12_000_000

export const CATEGORY_BUDGETS: Partial<Record<CategoryId, number>> = {
  housing: 5_000_000,
  food: 3_000_000,
  shopping: 2_000_000,
  transport: 1_000_000,
  entertainment: 500_000,
  health: 1_000_000,
}

export interface MonthlyCashflowPoint {
  month: string
  income: number
  expense: number
}

export const CASHFLOW_HISTORY: MonthlyCashflowPoint[] = [
  { month: 'T7', income: 18_000_000, expense: 10_400_000 },
  { month: 'T8', income: 19_200_000, expense: 11_100_000 },
  { month: 'T9', income: 18_500_000, expense: 9_800_000 },
  { month: 'T10', income: 20_500_000, expense: 12_300_000 },
  { month: 'T11', income: 19_000_000, expense: 9_500_000 },
  { month: 'T12', income: 22_000_000, expense: 8_625_000 },
]

export const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    title: 'Lương tháng 12',
    amount: 18_500_000,
    type: 'income',
    category: 'salary',
    date: '2026-12-01',
    note: 'Chuyển khoản công ty',
  },
  {
    id: 'tx-2',
    title: 'Tiền thuê nhà & điện nước',
    amount: 4_800_000,
    type: 'expense',
    category: 'housing',
    date: '2026-12-02',
    note: 'Bao gồm phí quản lý và internet',
  },
  {
    id: 'tx-3',
    title: 'Đi siêu thị tuần 1',
    amount: 920_000,
    type: 'expense',
    category: 'food',
    date: '2026-12-04',
    note: 'Thực phẩm tươi và đồ gia dụng',
  },
  {
    id: 'tx-4',
    title: 'Dự án thiết kế landing page',
    amount: 3_500_000,
    type: 'income',
    category: 'freelance',
    date: '2026-12-05',
    note: 'Thanh toán đợt cuối',
  },
  {
    id: 'tx-5',
    title: 'Đổ xăng & gửi xe',
    amount: 350_000,
    type: 'expense',
    category: 'transport',
    date: '2026-12-06',
  },
  {
    id: 'tx-6',
    title: 'Cà phê & ăn trưa với bạn',
    amount: 245_000,
    type: 'expense',
    category: 'food',
    date: '2026-12-08',
  },
  {
    id: 'tx-7',
    title: 'Mua bàn phím cơ',
    amount: 1_450_000,
    type: 'expense',
    category: 'shopping',
    date: '2026-12-09',
    note: 'Nâng cấp góc làm việc',
  },
  {
    id: 'tx-8',
    title: 'Vé xem phim cuối tuần',
    amount: 260_000,
    type: 'expense',
    category: 'entertainment',
    date: '2026-12-10',
  },
  {
    id: 'tx-9',
    title: 'Khám răng định kỳ',
    amount: 600_000,
    type: 'expense',
    category: 'health',
    date: '2026-12-11',
  },
]
