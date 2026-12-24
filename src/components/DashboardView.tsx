import { useMemo } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import {
  ArrowRight,
  Pencil,
  Trash2,
  Plus,
  TrendingUp,
  TrendingDown,
  Wallet,
  Target,
} from 'lucide-react';
import { CATEGORY_MAP, PAYMENT_METHOD_MAP } from '../lib/constants';
import { formatCurrency, formatDateThai, formatMonthLabel } from '../lib/format';
import {
  computeExpenseBreakdown,
  computeMonthlySummary,
  computeTrendSeries,
} from '../lib/analytics';
import { BudgetAlertsBanner } from './BudgetAlertsBanner';
import type {
  BudgetAlert,
  CategoryBudget,
  ExpenseCategoryKey,
  TransactionRecord,
  TransactionType,
} from '../types';

interface DashboardViewProps {
  selectedMonth: string;
  allTransactions: TransactionRecord[];
  monthTransactions: TransactionRecord[];
  categoryBudgets: CategoryBudget[];
  monthlyBudget: number;
  alerts: BudgetAlert[];
  dataLoading: boolean;
  onAddTransaction: (type?: TransactionType) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onDeleteTransaction: (tx: TransactionRecord) => void;
  onOpenTransactions: (categoryFilter?: ExpenseCategoryKey) => void;
  onOpenBudgets: () => void;
}

export function DashboardView({
  selectedMonth,
  allTransactions,
  monthTransactions,
  categoryBudgets,
  monthlyBudget,
  alerts,
  dataLoading,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onOpenTransactions,
  onOpenBudgets,
}: DashboardViewProps) {
  const summary = useMemo(() => computeMonthlySummary(monthTransactions), [monthTransactions]);
  const breakdown = useMemo(
    () => computeExpenseBreakdown(monthTransactions, categoryBudgets),
    [monthTransactions, categoryBudgets]
  );
  const trendData = useMemo(
    () => computeTrendSeries(allTransactions, selectedMonth, 6),
    [allTransactions, selectedMonth]
  );

  const budgetUsagePct =
    monthlyBudget > 0 ? Math.round((summary.totalExpense / monthlyBudget) * 1000) / 10 : 0;
  const budgetRemaining = monthlyBudget - summary.totalExpense;
  const recentItems = monthTransactions.slice(0, 6);

  if (dataLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[116px] rounded-xl bg-white border border-[#E0E5E1]" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-[390px] rounded-xl bg-white border border-[#E0E5E1]" />
          <div className="lg:col-span-7 h-[390px] rounded-xl bg-white border border-[#E0E5E1]" />
        </div>
        <div className="h-[280px] rounded-xl bg-white border border-[#E0E5E1]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Budget Warning / Exceeded Alert Banner */}
      <BudgetAlertsBanner alerts={alerts} onManageBudgets={onOpenBudgets} />

      {/* 4-Column KPI Summary Strip (flat single-elevation surface with hairline dividers) */}
      <section
        aria-label="สรุปยอดประจำเดือน"
        className="bg-white border border-[#E0E5E1] rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E0E5E1]"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 text-xs text-[#526057] mb-2">
            <span>รายรับรวม</span>
            <TrendingUp className="w-4 h-4 text-[#15803D]" />
          </div>
          <p className="text-2xl font-mono tabular-nums font-semibold text-[#15803D] tracking-tight">
            {formatCurrency(summary.totalIncome)}
          </p>
          <p className="text-xs text-[#748379] mt-1.5 font-mono tabular-nums">
            {summary.incomeCount} รายการ
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 text-xs text-[#526057] mb-2">
            <span>รายจ่ายรวม</span>
            <TrendingDown className="w-4 h-4 text-[#B91C1C]" />
          </div>
          <p className="text-2xl font-mono tabular-nums font-semibold text-[#B91C1C] tracking-tight">
            {formatCurrency(summary.totalExpense)}
          </p>
          <p className="text-xs text-[#748379] mt-1.5 font-mono tabular-nums">
            {summary.expenseCount} รายการ
          </p>
        </div>

        <div className="p-5 sm:p-6 sm:border-t xl:border-t-0 border-[#E0E5E1]">
          <div className="flex items-center justify-between gap-2 text-xs text-[#526057] mb-2">
            <span>คงเหลือสุทธิ</span>
            <Wallet className="w-4 h-4 text-[#14532D]" />
          </div>
          <p
            className={`text-2xl font-mono tabular-nums font-semibold tracking-tight ${
              summary.balance >= 0 ? 'text-[#141A16]' : 'text-[#B91C1C]'
            }`}
          >
            {formatCurrency(summary.balance, { signed: summary.balance < 0 })}
          </p>
          <p className="text-xs text-[#748379] mt-1.5">
            {summary.totalIncome > 0
              ? `อัตราการออม ${summary.savingsRatePct}%`
              : `ประจำเดือน${formatMonthLabel(selectedMonth, true)}`}
          </p>
        </div>

        <div className="p-5 sm:p-6 sm:border-t xl:border-t-0 border-[#E0E5E1]">
          <div className="flex items-center justify-between gap-2 text-xs text-[#526057] mb-2">
            <span>งบประมาณคงเหลือ</span>
            <Target
              className={`w-4 h-4 ${
                monthlyBudget > 0 && budgetRemaining < 0 ? 'text-[#B91C1C]' : 'text-[#14532D]'
              }`}
            />
          </div>
          {monthlyBudget > 0 ? (
            <>
              <p
                className={`text-2xl font-mono tabular-nums font-semibold tracking-tight ${
                  budgetRemaining < 0 ? 'text-[#B91C1C]' : 'text-[#141A16]'
                }`}
              >
                {budgetRemaining < 0
                  ? `เกิน ${formatCurrency(Math.abs(budgetRemaining))}`
                  : formatCurrency(budgetRemaining)}
              </p>
              <div className="mt-2.5 flex items-center gap-2.5">
                <div className="flex-1 h-1.5 bg-[#EFF1EF] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      budgetUsagePct > 100
                        ? 'bg-[#B91C1C]'
                        : budgetUsagePct >= 80
                          ? 'bg-[#D97706]'
                          : 'bg-[#14532D]'
                    }`}
                    style={{ width: `${Math.min(100, budgetUsagePct)}%` }}
                  />
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[#526057] shrink-0">
                  {budgetUsagePct}%
                </span>
              </div>
            </>
          ) : (
            <>
              <p className="text-base font-medium text-[#526057] mt-1">ยังไม่ตั้งงบรายเดือน</p>
              <button
                type="button"
                onClick={onOpenBudgets}
                className="text-xs font-medium text-[#14532D] hover:underline mt-1.5"
              >
                ตั้งงบประมาณเพื่อรับการแจ้งเตือน
              </button>
            </>
          )}
        </div>
      </section>

      {/* Main Analytics Grid: Donut Category Share + 6-Month Cash Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Category Expense Breakdown Donut */}
        <section className="lg:col-span-5 bg-white border border-[#E0E5E1] rounded-xl p-5 sm:p-6 flex flex-col min-w-0">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#141A16]">สัดส่วนค่าใช้จ่ายรายหมวดหมู่</h2>
              <p className="text-xs text-[#748379] mt-0.5">
                เดือน{formatMonthLabel(selectedMonth)} · {breakdown.length} หมวดหมู่
              </p>
            </div>
          </div>

          {breakdown.length === 0 ? (
            <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center text-center px-4 py-8">
              <p className="text-sm font-medium text-[#526057] mb-1">
                ยังไม่มีรายจ่ายในเดือน{formatMonthLabel(selectedMonth, true)}
              </p>
              <p className="text-xs text-[#748379] mb-4">
                เมื่อบันทึกรายจ่าย กราฟสัดส่วนตามหมวดหมู่จะแสดงที่นี่ทันที
              </p>
              <button
                type="button"
                onClick={() => onAddTransaction('expense')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#14532D] bg-[#EBF3EE] hover:bg-[#DCE9E1] rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่มรายจ่ายรายการแรก
              </button>
            </div>
          ) : (
            <div className="flex flex-col flex-1 gap-5">
              <div className="relative h-[220px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdown}
                      dataKey="amount"
                      nameKey="shortLabel"
                      cx="50%"
                      cy="50%"
                      innerRadius={64}
                      outerRadius={94}
                      paddingAngle={2}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    >
                      {breakdown.map((entry) => (
                        <Cell
                          key={entry.category}
                          fill={entry.color}
                          className="cursor-pointer outline-none"
                          onClick={() => onOpenTransactions(entry.category)}
                        />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const item = payload[0].payload as (typeof breakdown)[number];
                        return (
                          <div className="bg-white border border-[#E0E5E1] rounded-lg px-3 py-2 text-xs shadow-sm">
                            <p className="font-semibold text-[#141A16]">{item.label}</p>
                            <p className="font-mono tabular-nums text-[#526057] mt-0.5">
                              {formatCurrency(item.amount)} · {item.pct.toFixed(1)}%
                            </p>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] text-[#748379]">รายจ่ายรวม</span>
                  <span className="text-base font-mono tabular-nums font-semibold text-[#141A16] mt-0.5">
                    {formatCurrency(summary.totalExpense, { compact: summary.totalExpense >= 1000000 })}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[#E0E5E1] pt-4">
                {breakdown.slice(0, 6).map((item) => {
                  const isOverLimit = item.limit > 0 && item.amount > item.limit;
                  return (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() => onOpenTransactions(item.category)}
                      className="w-full text-left group"
                    >
                      <div className="flex items-center justify-between gap-3 text-xs mb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                            style={{ backgroundColor: item.color }}
                            aria-hidden="true"
                          />
                          <span className="font-medium text-[#141A16] group-hover:text-[#14532D] truncate">
                            {item.shortLabel}
                          </span>
                          {isOverLimit && (
                            <span className="text-[11px] text-[#B91C1C] font-medium shrink-0">
                              เกินงบ
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                          <span className="text-[#141A16] font-medium">
                            {formatCurrency(item.amount)}
                          </span>
                          <span className="text-[#748379] w-11 text-right">
                            {item.pct.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-1 w-full bg-[#EFF1EF] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(2, item.pct)}%`,
                            backgroundColor: isOverLimit ? '#B91C1C' : item.color,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Right: 6-Month Income vs Expense Trend */}
        <section className="lg:col-span-7 bg-white border border-[#E0E5E1] rounded-xl p-5 sm:p-6 flex flex-col min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#141A16]">แนวโน้มรายรับ–รายจ่าย 6 เดือน</h2>
              <p className="text-xs text-[#748379] mt-0.5">
                เปรียบเทียบกระแสเงินสดรายเดือนจนถึง{formatMonthLabel(selectedMonth, true)}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#526057]">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-[#14532D]" aria-hidden="true" />
                รายรับ
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-[3px] bg-[#C2410C]" aria-hidden="true" />
                รายจ่าย
              </span>
            </div>
          </div>

          <div className="h-[300px] sm:h-[320px] w-full min-w-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 8, right: 8, left: -6, bottom: 0 }} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8ECE9" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#526057', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#748379', fontSize: 11 }}
                  tickFormatter={(val: number) => (val === 0 ? '0' : formatCurrency(val, { compact: true }))}
                />
                <RechartsTooltip
                  cursor={{ fill: '#F6F7F6' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const point = payload[0].payload as (typeof trendData)[number];
                    return (
                      <div className="bg-white border border-[#E0E5E1] rounded-lg px-3.5 py-2.5 text-xs shadow-sm space-y-1">
                        <p className="font-semibold text-[#141A16] mb-1">
                          {formatMonthLabel(point.month)}
                        </p>
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-[#526057]">รายรับ</span>
                          <span className="font-mono tabular-nums font-medium text-[#15803D]">
                            {formatCurrency(point.income)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-[#526057]">รายจ่าย</span>
                          <span className="font-mono tabular-nums font-medium text-[#B91C1C]">
                            {formatCurrency(point.expense)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-6 pt-1 border-t border-[#E0E5E1]">
                          <span className="text-[#526057]">สุทธิ</span>
                          <span
                            className={`font-mono tabular-nums font-semibold ${
                              point.balance >= 0 ? 'text-[#141A16]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {formatCurrency(point.balance, { signed: true })}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="income" name="รายรับ" fill="#14532D" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="expense" name="รายจ่าย" fill="#C2410C" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Recent Transactions Compact Table */}
      <section className="bg-white border border-[#E0E5E1] rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#E0E5E1] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#141A16]">รายการล่าสุดประจำเดือน</h2>
            <p className="text-xs text-[#748379] mt-0.5">
              แสดง {recentItems.length} จากทั้งหมด {monthTransactions.length} รายการ
            </p>
          </div>
          {monthTransactions.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenTransactions()}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0"
            >
              ดูทั้งหมด
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {recentItems.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#526057] mb-1">
              ยังไม่มีรายการรายรับ–รายจ่ายในเดือน{formatMonthLabel(selectedMonth)}
            </p>
            <p className="text-xs text-[#748379] mb-5">
              เริ่มต้นจดบันทึกรายการแรกเพื่อติดตามกระแสเงินสดและการแจ้งเตือนงบประมาณ
            </p>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => onAddTransaction('income')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#15803D] bg-[#EBF3EE] hover:bg-[#DCE9E1] rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่มรายรับ
              </button>
              <button
                type="button"
                onClick={() => onAddTransaction('expense')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่มรายจ่าย
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#E0E5E1] bg-[#FAFBFB] text-left text-xs font-medium text-[#526057]">
                  <th className="py-3 px-5 sm:px-6 whitespace-nowrap">วันที่</th>
                  <th className="py-3 px-4 whitespace-nowrap">รายการและหมวดหมู่</th>
                  <th className="py-3 px-4 hidden md:table-cell whitespace-nowrap">ช่องทาง</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">จำนวนเงิน</th>
                  <th className="py-3 px-5 sm:px-6 text-right whitespace-nowrap">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF1EF]">
                {recentItems.map((tx) => {
                  const cat = CATEGORY_MAP[tx.category];
                  const isIncome = tx.type === 'income';
                  return (
                    <tr key={tx.id} className="hover:bg-[#FAFBFB] transition-colors">
                      <td className="py-3 px-5 sm:px-6 font-mono tabular-nums text-xs text-[#526057] whitespace-nowrap">
                        {formatDateThai(tx.date)}
                      </td>
                      <td className="py-3 px-4 min-w-[180px]">
                        <p className="font-medium text-[#141A16] truncate max-w-[320px]">
                          {tx.note || cat.label}
                        </p>
                        <p className="text-xs text-[#748379] mt-0.5">
                          {isIncome ? 'รายรับ' : 'รายจ่าย'} · {cat.label}
                        </p>
                      </td>
                      <td className="py-3 px-4 hidden md:table-cell text-xs text-[#526057] whitespace-nowrap">
                        {PAYMENT_METHOD_MAP[tx.paymentMethod]}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          isIncome ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {formatCurrency(isIncome ? tx.amount : -tx.amount, { signed: true })}
                      </td>
                      <td className="py-3 px-5 sm:px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTransaction(tx)}
                            aria-label="แก้ไขรายการ"
                            className="p-1.5 rounded-md text-[#526057] hover:bg-[#EFF1EF] hover:text-[#141A16] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(tx)}
                            aria-label="ลบรายการ"
                            className="p-1.5 rounded-md text-[#526057] hover:bg-red-50 hover:text-[#B91C1C] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
