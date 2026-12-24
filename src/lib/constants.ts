import type {
  CategoryKey,
  ExpenseCategoryKey,
  IncomeCategoryKey,
  PaymentMethodKey,
} from '../types';

export interface CategoryMeta<K extends CategoryKey = CategoryKey> {
  key: K;
  label: string;
  shortLabel: string;
  color: string;
  type: 'income' | 'expense';
}

export const INCOME_CATEGORIES: CategoryMeta<IncomeCategoryKey>[] = [
  { key: 'salary', label: 'เงินเดือน', shortLabel: 'เงินเดือน', color: '#14532D', type: 'income' },
  { key: 'freelance', label: 'งานฟรีแลนซ์', shortLabel: 'ฟรีแลนซ์', color: '#166534', type: 'income' },
  { key: 'business', label: 'ธุรกิจ / ค้าขาย', shortLabel: 'ธุรกิจ', color: '#15803D', type: 'income' },
  { key: 'investment', label: 'ลงทุน / ปันผล', shortLabel: 'ลงทุน', color: '#0F766E', type: 'income' },
  { key: 'bonus', label: 'โบนัส / ของขวัญ', shortLabel: 'โบนัส', color: '#047857', type: 'income' },
  { key: 'other_income', label: 'รายรับอื่นๆ', shortLabel: 'อื่นๆ', color: '#4D7C0F', type: 'income' },
];

export const EXPENSE_CATEGORIES: CategoryMeta<ExpenseCategoryKey>[] = [
  { key: 'food', label: 'อาหารและเครื่องดื่ม', shortLabel: 'อาหาร', color: '#14532D', type: 'expense' },
  { key: 'housing', label: 'ที่อยู่อาศัย / ค่าเช่า', shortLabel: 'ที่อยู่อาศัย', color: '#1E3A5F', type: 'expense' },
  { key: 'transport', label: 'เดินทางและขนส่ง', shortLabel: 'เดินทาง', color: '#0F766E', type: 'expense' },
  { key: 'utilities', label: 'ค่าน้ำ / ค่าไฟ / อินเทอร์เน็ต', shortLabel: 'สาธารณูปโภค', color: '#334155', type: 'expense' },
  { key: 'shopping', label: 'ช้อปปิ้งและของใช้', shortLabel: 'ช้อปปิ้ง', color: '#B45309', type: 'expense' },
  { key: 'health', label: 'สุขภาพและการแพทย์', shortLabel: 'สุขภาพ', color: '#0369A1', type: 'expense' },
  { key: 'entertainment', label: 'บันเทิงและพักผ่อน', shortLabel: 'บันเทิง', color: '#9A3412', type: 'expense' },
  { key: 'education', label: 'การศึกษาและพัฒนาตนเอง', shortLabel: 'การศึกษา', color: '#475569', type: 'expense' },
  { key: 'savings', label: 'เงินออมและประกัน', shortLabel: 'เงินออม', color: '#15803D', type: 'expense' },
  { key: 'other_expense', label: 'รายจ่ายอื่นๆ', shortLabel: 'อื่นๆ', color: '#64748B', type: 'expense' },
];

export const ALL_CATEGORIES: CategoryMeta[] = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

export const CATEGORY_MAP: Record<CategoryKey, CategoryMeta> = ALL_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<CategoryKey, CategoryMeta>
);

export const INCOME_CATEGORY_KEYS = INCOME_CATEGORIES.map((c) => c.key);
export const EXPENSE_CATEGORY_KEYS = EXPENSE_CATEGORIES.map((c) => c.key);

export interface PaymentMethodMeta {
  key: PaymentMethodKey;
  label: string;
}

export const PAYMENT_METHODS: PaymentMethodMeta[] = [
  { key: 'promptpay', label: 'พร้อมเพย์' },
  { key: 'bank', label: 'โอนผ่านธนาคาร' },
  { key: 'cash', label: 'เงินสด' },
  { key: 'credit', label: 'บัตรเครดิต' },
  { key: 'ewallet', label: 'อีวอลเล็ต' },
];

export const PAYMENT_METHOD_MAP: Record<PaymentMethodKey, string> = PAYMENT_METHODS.reduce(
  (acc, item) => {
    acc[item.key] = item.label;
    return acc;
  },
  {} as Record<PaymentMethodKey, string>
);

// Validation limits synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  displayNameMinLength: 1,
  displayNameMaxLength: 120,
  emailMinLength: 3,
  emailMaxLength: 160,
  emailPattern: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  noteMaxLength: 240,
  amountMin: 0.01,
  amountMax: 100000000,
  budgetMin: 0,
  budgetMax: 100000000,
  alertThresholdMin: 10,
  alertThresholdMax: 100,
  datePattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  monthPattern: /^[0-9]{4}-[0-9]{2}$/,
  defaultMonthlyBudget: 25000,
  defaultAlertThresholdPct: 80,
} as const;
