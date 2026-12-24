import { CATEGORY_MAP, EXPENSE_CATEGORIES } from './constants';
import { formatCurrency, formatMonthLabel, getRecentMonthKeys } from './format';
import type {
  BudgetAlert,
  CategoryBudget,
  ExpenseCategoryKey,
  TransactionRecord,
} from '../types';

export interface MonthlySummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  savingsRatePct: number;
  txCount: number;
  incomeCount: number;
  expenseCount: number;
}

export interface CategoryBreakdownItem {
  category: ExpenseCategoryKey;
  label: string;
  shortLabel: string;
  color: string;
  amount: number;
  pct: number;
  count: number;
  limit: number;
}

export interface TrendPoint {
  month: string;
  label: string;
  income: number;
  expense: number;
  balance: number;
}

export function computeMonthlySummary(transactions: TransactionRecord[]): MonthlySummary {
  let totalIncome = 0;
  let totalExpense = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const tx of transactions) {
    if (tx.type === 'income') {
      totalIncome += tx.amount;
      incomeCount += 1;
    } else {
      totalExpense += tx.amount;
      expenseCount += 1;
    }
  }

  const balance = totalIncome - totalExpense;
  const savingsRatePct =
    totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 1000) / 10 : 0;

  return {
    totalIncome,
    totalExpense,
    balance,
    savingsRatePct,
    txCount: transactions.length,
    incomeCount,
    expenseCount,
  };
}

export function computeExpenseBreakdown(
  monthTransactions: TransactionRecord[],
  categoryBudgets: CategoryBudget[]
): CategoryBreakdownItem[] {
  const budgetMap = new Map<ExpenseCategoryKey, number>();
  for (const b of categoryBudgets) {
    budgetMap.set(b.category, b.monthlyLimit);
  }

  const totals = new Map<ExpenseCategoryKey, { amount: number; count: number }>();
  let grandTotal = 0;

  for (const tx of monthTransactions) {
    if (tx.type !== 'expense') continue;
    const key = tx.category as ExpenseCategoryKey;
    const prev = totals.get(key) ?? { amount: 0, count: 0 };
    totals.set(key, { amount: prev.amount + tx.amount, count: prev.count + 1 });
    grandTotal += tx.amount;
  }

  const rows: CategoryBreakdownItem[] = [];
  for (const cat of EXPENSE_CATEGORIES) {
    const entry = totals.get(cat.key);
    if (!entry || entry.amount <= 0) continue;
    rows.push({
      category: cat.key,
      label: cat.label,
      shortLabel: cat.shortLabel,
      color: cat.color,
      amount: entry.amount,
      pct: grandTotal > 0 ? Math.round((entry.amount / grandTotal) * 1000) / 10 : 0,
      count: entry.count,
      limit: budgetMap.get(cat.key) ?? 0,
    });
  }

  rows.sort((a, b) => b.amount - a.amount);
  return rows;
}

export function computeTrendSeries(
  allTransactions: TransactionRecord[],
  anchorMonth: string,
  monthCount = 6
): TrendPoint[] {
  const keys = getRecentMonthKeys(anchorMonth, monthCount);
  const buckets = new Map<string, { income: number; expense: number }>();
  for (const k of keys) {
    buckets.set(k, { income: 0, expense: 0 });
  }

  for (const tx of allTransactions) {
    const bucket = buckets.get(tx.month);
    if (!bucket) continue;
    if (tx.type === 'income') {
      bucket.income += tx.amount;
    } else {
      bucket.expense += tx.amount;
    }
  }

  return keys.map((month) => {
    const data = buckets.get(month) ?? { income: 0, expense: 0 };
    return {
      month,
      label: formatMonthLabel(month, true).replace(/ \d{4}$/, ''),
      income: Math.round(data.income * 100) / 100,
      expense: Math.round(data.expense * 100) / 100,
      balance: Math.round((data.income - data.expense) * 100) / 100,
    };
  });
}

export function computeBudgetAlerts(params: {
  monthKey: string;
  monthExpense: number;
  monthlyBudget: number;
  alertThresholdPct: number;
  categoryBudgets: CategoryBudget[];
  monthTransactions: TransactionRecord[];
}): BudgetAlert[] {
  const alerts: BudgetAlert[] = [];
  const { monthKey, monthExpense, monthlyBudget, alertThresholdPct, categoryBudgets, monthTransactions } =
    params;

  if (monthlyBudget > 0) {
    const ratioPct = Math.round((monthExpense / monthlyBudget) * 1000) / 10;
    if (monthExpense > monthlyBudget) {
      const over = monthExpense - monthlyBudget;
      alerts.push({
        id: `overall_${monthKey}_exceeded`,
        scope: 'overall',
        severity: 'exceeded',
        title: `ใช้จ่ายเกินงบประมาณประจำเดือนแล้ว`,
        description: `เดือน${formatMonthLabel(monthKey)} ใช้จ่ายไป ${formatCurrency(monthExpense)} เกินงบ ${formatCurrency(monthlyBudget)} อยู่ ${formatCurrency(over)}`,
        spent: monthExpense,
        limit: monthlyBudget,
        ratioPct,
      });
    } else if (ratioPct >= alertThresholdPct) {
      const remaining = Math.max(0, monthlyBudget - monthExpense);
      alerts.push({
        id: `overall_${monthKey}_warning`,
        scope: 'overall',
        severity: 'warning',
        title: `ใกล้ถึงงบประมาณประจำเดือน (${ratioPct}%)`,
        description: `ใช้จ่ายไปแล้ว ${formatCurrency(monthExpense)} จากงบ ${formatCurrency(monthlyBudget)} เหลืองบใช้ได้อีก ${formatCurrency(remaining)}`,
        spent: monthExpense,
        limit: monthlyBudget,
        ratioPct,
      });
    }
  }

  const spentByCategory = new Map<ExpenseCategoryKey, number>();
  for (const tx of monthTransactions) {
    if (tx.type !== 'expense') continue;
    const key = tx.category as ExpenseCategoryKey;
    spentByCategory.set(key, (spentByCategory.get(key) ?? 0) + tx.amount);
  }

  for (const cb of categoryBudgets) {
    if (cb.monthlyLimit <= 0) continue;
    const spent = spentByCategory.get(cb.category) ?? 0;
    const ratioPct = Math.round((spent / cb.monthlyLimit) * 1000) / 10;
    const meta = CATEGORY_MAP[cb.category];

    if (spent > cb.monthlyLimit) {
      alerts.push({
        id: `cat_${cb.category}_${monthKey}_exceeded`,
        scope: 'category',
        severity: 'exceeded',
        title: `หมวด${meta.shortLabel} เกินงบแล้ว`,
        description: `ใช้ไป ${formatCurrency(spent)} จากงบ ${formatCurrency(cb.monthlyLimit)} (เกิน ${formatCurrency(spent - cb.monthlyLimit)})`,
        spent,
        limit: cb.monthlyLimit,
        ratioPct,
        category: cb.category,
      });
    } else if (ratioPct >= alertThresholdPct) {
      alerts.push({
        id: `cat_${cb.category}_${monthKey}_warning`,
        scope: 'category',
        severity: 'warning',
        title: `หมวด${meta.shortLabel} ใกล้เต็มงบ (${ratioPct}%)`,
        description: `ใช้ไป ${formatCurrency(spent)} จากงบ ${formatCurrency(cb.monthlyLimit)} เหลือ ${formatCurrency(cb.monthlyLimit - spent)}`,
        spent,
        limit: cb.monthlyLimit,
        ratioPct,
        category: cb.category,
      });
    }
  }

  // Exceeded alerts first, then overall before category
  alerts.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'exceeded' ? -1 : 1;
    if (a.scope !== b.scope) return a.scope === 'overall' ? -1 : 1;
    return b.ratioPct - a.ratioPct;
  });

  return alerts;
}
