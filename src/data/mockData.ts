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

export const DEFAULT_MONTHLY_BUDGET = 12_000_000

export const DEFAULT_CATEGORY_BUDGETS: Record<
  'housing' | 'food' | 'shopping' | 'transport' | 'entertainment' | 'health',
  number
> = {
  housing: 5_000_000,
  food: 3_000_000,
  shopping: 2_000_000,
  transport: 1_000_000,
  entertainment: 600_000,
  health: 1_000_000,
}

export interface MonthlyCashflowPoint {
  monthKey: string
  month: string
  income: number
  expense: number
  isSelected?: boolean
}

function buildDateInMonth(baseDate: Date, monthOffset: number, day: number): string {
  const target = new Date(baseDate.getFullYear(), baseDate.getMonth() + monthOffset, 1)
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  const safeDay = Math.min(day, maxDay)
  const y = target.getFullYear()
  const m = String(target.getMonth() + 1).padStart(2, '0')
  const d = String(safeDay).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function createInitialTransactions(): Transaction[] {
  const now = new Date()

  const currentMonthTx: Transaction[] = [
    {
      id: 'tx-cur-1',
      title: 'Lương hàng tháng',
      amount: 18_500_000,
      type: 'income',
      category: 'salary',
      date: buildDateInMonth(now, 0, 1),
      note: 'Chuyển khoản công ty',
    },
    {
      id: 'tx-cur-2',
      title: 'Tiền thuê nhà & điện nước',
      amount: 4_800_000,
      type: 'expense',
      category: 'housing',
      date: buildDateInMonth(now, 0, 2),
      note: 'Bao gồm phí quản lý và internet',
    },
    {
      id: 'tx-cur-3',
      title: 'Đi siêu thị tuần 1',
      amount: 920_000,
      type: 'expense',
      category: 'food',
      date: buildDateInMonth(now, 0, 4),
      note: 'Thực phẩm tươi và đồ gia dụng',
    },
    {
      id: 'tx-cur-4',
      title: 'Dự án thiết kế landing page',
      amount: 3_500_000,
      type: 'income',
      category: 'freelance',
      date: buildDateInMonth(now, 0, 5),
      note: 'Thanh toán đợt cuối',
    },
    {
      id: 'tx-cur-5',
      title: 'Đổ xăng & gửi xe',
      amount: 350_000,
      type: 'expense',
      category: 'transport',
      date: buildDateInMonth(now, 0, 6),
    },
    {
      id: 'tx-cur-6',
      title: 'Cà phê & ăn trưa với bạn',
      amount: 245_000,
      type: 'expense',
      category: 'food',
      date: buildDateInMonth(now, 0, 8),
    },
    {
      id: 'tx-cur-7',
      title: 'Mua bàn phím cơ',
      amount: 1_450_000,
      type: 'expense',
      category: 'shopping',
      date: buildDateInMonth(now, 0, 9),
      note: 'Nâng cấp góc làm việc',
    },
    {
      id: 'tx-cur-8',
      title: 'Vé xem phim cuối tuần',
      amount: 260_000,
      type: 'expense',
      category: 'entertainment',
      date: buildDateInMonth(now, 0, 10),
    },
    {
      id: 'tx-cur-9',
      title: 'Khám răng định kỳ',
      amount: 600_000,
      type: 'expense',
      category: 'health',
      date: buildDateInMonth(now, 0, 11),
    },
  ]

  const historicalSnapshots = [
    { offset: -1, salary: 18_500_000, freelance: 1_500_000, housing: 4_800_000, food: 2_650_000, shopping: 1_200_000, transport: 650_000 },
    { offset: -2, salary: 18_500_000, freelance: 2_000_000, housing: 4_900_000, food: 3_100_000, shopping: 2_800_000, transport: 800_000 },
    { offset: -3, salary: 18_000_000, freelance: 1_000_000, housing: 4_750_000, food: 2_500_000, shopping: 1_400_000, transport: 700_000 },
    { offset: -4, salary: 18_000_000, freelance: 1_200_000, housing: 4_800_000, food: 2_900_000, shopping: 1_900_000, transport: 750_000 },
    { offset: -5, salary: 17_500_000, freelance: 800_000, housing: 4_700_000, food: 2_700_000, shopping: 1_500_000, transport: 680_000 },
  ]

  const historyTx: Transaction[] = historicalSnapshots.flatMap((snap) => [
    {
      id: `tx-h${snap.offset}-sal`,
      title: 'Lương hàng tháng',
      amount: snap.salary,
      type: 'income',
      category: 'salary',
      date: buildDateInMonth(now, snap.offset, 1),
    },
    {
      id: `tx-h${snap.offset}-free`,
      title: 'Thu nhập freelance',
      amount: snap.freelance,
      type: 'income',
      category: 'freelance',
      date: buildDateInMonth(now, snap.offset, 14),
    },
    {
      id: `tx-h${snap.offset}-house`,
      title: 'Tiền nhà & hóa đơn',
      amount: snap.housing,
      type: 'expense',
      category: 'housing',
      date: buildDateInMonth(now, snap.offset, 3),
    },
    {
      id: `tx-h${snap.offset}-food`,
      title: 'Chi phí ăn uống',
      amount: snap.food,
      type: 'expense',
      category: 'food',
      date: buildDateInMonth(now, snap.offset, 12),
    },
    {
      id: `tx-h${snap.offset}-shop`,
      title: 'Mua sắm cá nhân',
      amount: snap.shopping,
      type: 'expense',
      category: 'shopping',
      date: buildDateInMonth(now, snap.offset, 19),
    },
    {
      id: `tx-h${snap.offset}-trans`,
      title: 'Di chuyển & xăng xe',
      amount: snap.transport,
      type: 'expense',
      category: 'transport',
      date: buildDateInMonth(now, snap.offset, 22),
    },
  ])

  return [...currentMonthTx, ...historyTx]
}
