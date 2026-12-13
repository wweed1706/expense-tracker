import type {
  CategoryId,
  CategoryMeta,
  IconName,
  RecurringItem,
  SavingsGoal,
  Transaction,
  Wallet,
  WalletType,
} from '../types/transaction'

export const WALLET_TYPE_META: Record<
  WalletType,
  { label: string; defaultColor: string; defaultIcon: Wallet['icon'] }
> = {
  cash: { label: 'Tiền mặt', defaultColor: '#1f9355', defaultIcon: 'wallet' },
  bank: { label: 'Ngân hàng', defaultColor: '#2a6fd6', defaultIcon: 'landmark' },
  ewallet: { label: 'Ví điện tử', defaultColor: '#a32048', defaultIcon: 'smartphone' },
  credit: { label: 'Thẻ tín dụng', defaultColor: '#7047cf', defaultIcon: 'credit-card' },
}

export const DEFAULT_WALLETS: Wallet[] = [
  {
    id: 'wallet-bank',
    name: 'Ngân hàng chính',
    type: 'bank',
    initialBalance: 15_000_000,
    color: '#2a6fd6',
    icon: 'landmark',
    isDefault: true,
  },
  {
    id: 'wallet-cash',
    name: 'Tiền mặt',
    type: 'cash',
    initialBalance: 2_500_000,
    color: '#1f9355',
    icon: 'wallet',
  },
  {
    id: 'wallet-momo',
    name: 'Ví MoMo',
    type: 'ewallet',
    initialBalance: 1_800_000,
    color: '#a32048',
    icon: 'smartphone',
  },
  {
    id: 'wallet-credit',
    name: 'Thẻ tín dụng',
    type: 'credit',
    initialBalance: 0,
    color: '#7047cf',
    icon: 'credit-card',
  },
]

export function getDefaultWalletId(wallets: Wallet[]): string {
  return wallets.find((w) => w.isDefault)?.id ?? wallets[0]?.id ?? 'wallet-bank'
}

export const DEFAULT_CATEGORIES: CategoryMeta[] = [
  {
    id: 'housing',
    label: 'Nhà cửa & Hóa đơn',
    type: 'expense',
    color: '#a32048',
    icon: 'home',
  },
  {
    id: 'food',
    label: 'Ăn uống',
    type: 'expense',
    color: '#d79211',
    icon: 'utensils',
  },
  {
    id: 'shopping',
    label: 'Mua sắm',
    type: 'expense',
    color: '#7047cf',
    icon: 'shopping-bag',
  },
  {
    id: 'transport',
    label: 'Di chuyển',
    type: 'expense',
    color: '#2a6fd6',
    icon: 'car',
  },
  {
    id: 'health',
    label: 'Sức khỏe',
    type: 'expense',
    color: '#10997a',
    icon: 'heart-pulse',
  },
  {
    id: 'entertainment',
    label: 'Giải trí',
    type: 'expense',
    color: '#c04765',
    icon: 'film',
  },
  {
    id: 'salary',
    label: 'Lương',
    type: 'income',
    color: '#1f9355',
    icon: 'briefcase',
  },
  {
    id: 'freelance',
    label: 'Freelance',
    type: 'income',
    color: '#10997a',
    icon: 'laptop',
  },
  {
    id: 'other',
    label: 'Khác',
    type: 'expense',
    color: '#746166',
    icon: 'more-horizontal',
  },
]

export const COLOR_PRESETS = [
  '#a32048',
  '#c04765',
  '#d79211',
  '#1f9355',
  '#10997a',
  '#2a6fd6',
  '#7047cf',
  '#746166',
]

export const ICON_OPTIONS: { id: IconName; label: string }[] = [
  { id: 'home', label: 'Nhà' },
  { id: 'utensils', label: 'Ăn uống' },
  { id: 'coffee', label: 'Cà phê' },
  { id: 'shopping-bag', label: 'Mua sắm' },
  { id: 'car', label: 'Xe' },
  { id: 'zap', label: 'Điện nước' },
  { id: 'heart-pulse', label: 'Sức khỏe' },
  { id: 'film', label: 'Giải trí' },
  { id: 'graduation-cap', label: 'Học tập' },
  { id: 'plane', label: 'Du lịch' },
  { id: 'gift', label: 'Quà tặng' },
  { id: 'briefcase', label: 'Lương' },
  { id: 'laptop', label: 'Freelance' },
  { id: 'more-horizontal', label: 'Khác' },
]

export const FALLBACK_CATEGORY: CategoryMeta = {
  id: 'other',
  label: 'Khác',
  type: 'expense',
  color: '#746166',
  icon: 'more-horizontal',
}

export function buildCategoryMap(
  categories: CategoryMeta[],
): Record<CategoryId, CategoryMeta> {
  return categories.reduce<Record<CategoryId, CategoryMeta>>((acc, cat) => {
    acc[cat.id] = cat
    return acc
  }, {})
}

export function getCategoryMeta(
  categoryMap: Record<CategoryId, CategoryMeta>,
  id: CategoryId,
): CategoryMeta {
  return categoryMap[id] ?? FALLBACK_CATEGORY
}

export const DEFAULT_MONTHLY_BUDGET = 12_000_000

export const DEFAULT_CATEGORY_BUDGETS: Record<string, number> = {
  housing: 5_000_000,
  food: 3_000_000,
  shopping: 2_000_000,
  transport: 1_000_000,
  entertainment: 600_000,
  health: 1_000_000,
}

export const DEFAULT_RECURRING_ITEMS: RecurringItem[] = [
  {
    id: 'rec-salary',
    title: 'Lương hàng tháng',
    amount: 18_500_000,
    type: 'income',
    category: 'salary',
    walletId: 'wallet-bank',
    dayOfMonth: 1,
    note: 'Chuyển khoản công ty',
    active: true,
  },
  {
    id: 'rec-rent',
    title: 'Tiền thuê nhà & điện nước',
    amount: 4_800_000,
    type: 'expense',
    category: 'housing',
    walletId: 'wallet-bank',
    dayOfMonth: 2,
    note: 'Bao gồm phí quản lý và internet',
    active: true,
  },
  {
    id: 'rec-gym',
    title: 'Gói tập gym hàng tháng',
    amount: 450_000,
    type: 'expense',
    category: 'health',
    walletId: 'wallet-momo',
    dayOfMonth: 5,
    active: false,
  },
]

export const DEFAULT_SAVINGS_GOALS: SavingsGoal[] = [
  {
    id: 'goal-emergency',
    title: 'Quỹ dự phòng 6 tháng',
    targetAmount: 60_000_000,
    savedAmount: 38_500_000,
    color: '#a32048',
    deadline: '2027-06-30',
  },
  {
    id: 'goal-travel',
    title: 'Du lịch Đà Lạt',
    targetAmount: 10_000_000,
    savedAmount: 7_200_000,
    color: '#10997a',
    deadline: '2027-02-15',
  },
  {
    id: 'goal-laptop',
    title: 'Nâng cấp góc làm việc',
    targetAmount: 25_000_000,
    savedAmount: 11_000_000,
    color: '#7047cf',
  },
]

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
      walletId: 'wallet-bank',
      date: buildDateInMonth(now, 0, 1),
      note: 'Chuyển khoản công ty',
    },
    {
      id: 'tx-cur-2',
      title: 'Tiền thuê nhà & điện nước',
      amount: 4_800_000,
      type: 'expense',
      category: 'housing',
      walletId: 'wallet-bank',
      date: buildDateInMonth(now, 0, 2),
      note: 'Bao gồm phí quản lý và internet',
    },
    {
      id: 'tx-cur-transfer-1',
      title: 'Nạp tiền vào Ví MoMo',
      amount: 2_000_000,
      type: 'transfer',
      category: 'transfer',
      walletId: 'wallet-bank',
      toWalletId: 'wallet-momo',
      date: buildDateInMonth(now, 0, 3),
      note: 'Chuyển khoản nội bộ dùng ăn uống & sinh hoạt',
    },
    {
      id: 'tx-cur-3',
      title: 'Đi siêu thị tuần 1',
      amount: 920_000,
      type: 'expense',
      category: 'food',
      walletId: 'wallet-momo',
      date: buildDateInMonth(now, 0, 4),
      note: 'Thực phẩm tươi và đồ gia dụng',
    },
    {
      id: 'tx-cur-4',
      title: 'Dự án thiết kế landing page',
      amount: 3_500_000,
      type: 'income',
      category: 'freelance',
      walletId: 'wallet-bank',
      date: buildDateInMonth(now, 0, 5),
      note: 'Thanh toán đợt cuối',
    },
    {
      id: 'tx-cur-5',
      title: 'Đổ xăng & gửi xe',
      amount: 350_000,
      type: 'expense',
      category: 'transport',
      walletId: 'wallet-cash',
      date: buildDateInMonth(now, 0, 6),
    },
    {
      id: 'tx-cur-6',
      title: 'Cà phê & ăn trưa với bạn',
      amount: 245_000,
      type: 'expense',
      category: 'food',
      walletId: 'wallet-momo',
      date: buildDateInMonth(now, 0, 8),
    },
    {
      id: 'tx-cur-7',
      title: 'Mua bàn phím cơ',
      amount: 1_450_000,
      type: 'expense',
      category: 'shopping',
      walletId: 'wallet-credit',
      date: buildDateInMonth(now, 0, 9),
      note: 'Nâng cấp góc làm việc',
    },
    {
      id: 'tx-cur-8',
      title: 'Vé xem phim cuối tuần',
      amount: 260_000,
      type: 'expense',
      category: 'entertainment',
      walletId: 'wallet-momo',
      date: buildDateInMonth(now, 0, 10),
    },
    {
      id: 'tx-cur-9',
      title: 'Khám răng định kỳ',
      amount: 600_000,
      type: 'expense',
      category: 'health',
      walletId: 'wallet-bank',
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
      walletId: 'wallet-bank',
      date: buildDateInMonth(now, snap.offset, 1),
    },
    {
      id: `tx-h${snap.offset}-free`,
      title: 'Thu nhập freelance',
      amount: snap.freelance,
      type: 'income',
      category: 'freelance',
      walletId: 'wallet-bank',
      date: buildDateInMonth(now, snap.offset, 14),
    },
    {
      id: `tx-h${snap.offset}-house`,
      title: 'Tiền nhà & hóa đơn',
      amount: snap.housing,
      type: 'expense',
      category: 'housing',
      walletId: 'wallet-bank',
      date: buildDateInMonth(now, snap.offset, 3),
    },
    {
      id: `tx-h${snap.offset}-food`,
      title: 'Chi phí ăn uống',
      amount: snap.food,
      type: 'expense',
      category: 'food',
      walletId: 'wallet-momo',
      date: buildDateInMonth(now, snap.offset, 12),
    },
    {
      id: `tx-h${snap.offset}-shop`,
      title: 'Mua sắm cá nhân',
      amount: snap.shopping,
      type: 'expense',
      category: 'shopping',
      walletId: 'wallet-credit',
      date: buildDateInMonth(now, snap.offset, 19),
    },
    {
      id: `tx-h${snap.offset}-trans`,
      title: 'Di chuyển & xăng xe',
      amount: snap.transport,
      type: 'expense',
      category: 'transport',
      walletId: 'wallet-cash',
      date: buildDateInMonth(now, snap.offset, 22),
    },
  ])

  return [...currentMonthTx, ...historyTx]
}
