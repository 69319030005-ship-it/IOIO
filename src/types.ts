import type { Timestamp } from 'firebase/firestore';

export type TransactionType = 'income' | 'expense';

export type IncomeCategoryKey =
  | 'salary'
  | 'freelance'
  | 'business'
  | 'investment'
  | 'bonus'
  | 'other_income';

export type ExpenseCategoryKey =
  | 'food'
  | 'transport'
  | 'housing'
  | 'utilities'
  | 'shopping'
  | 'health'
  | 'entertainment'
  | 'education'
  | 'savings'
  | 'other_expense';

export type CategoryKey = IncomeCategoryKey | ExpenseCategoryKey;

export type PaymentMethodKey = 'cash' | 'bank' | 'credit' | 'promptpay' | 'ewallet';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  monthlyBudget: number;
  alertThresholdPct: number;
  currency: 'THB';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TransactionRecord {
  id: string;
  ownerId: string;
  type: TransactionType;
  amount: number;
  category: CategoryKey;
  note: string;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  paymentMethod: PaymentMethodKey;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CategoryBudget {
  category: ExpenseCategoryKey;
  ownerId: string;
  monthlyLimit: number;
  updatedAt: Timestamp | null;
}

export interface TransactionFormValues {
  type: TransactionType;
  amount: string;
  category: CategoryKey;
  note: string;
  date: string;
  paymentMethod: PaymentMethodKey;
}

export type AppView = 'dashboard' | 'transactions' | 'budgets';

export interface BudgetAlert {
  id: string;
  scope: 'overall' | 'category';
  severity: 'warning' | 'exceeded';
  title: string;
  description: string;
  spent: number;
  limit: number;
  ratioPct: number;
  category?: ExpenseCategoryKey;
}
