import { useEffect, useMemo, useState } from 'react';
import { Search, Pencil, Trash2, Download, Plus, X } from 'lucide-react';
import {
  ALL_CATEGORIES,
  CATEGORY_MAP,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHOD_MAP,
} from '../lib/constants';
import { formatCurrency, formatDateThai, formatMonthLabel } from '../lib/format';
import { computeMonthlySummary } from '../lib/analytics';
import type { CategoryKey, TransactionRecord, TransactionType } from '../types';

interface TransactionsViewProps {
  selectedMonth: string;
  allTransactions: TransactionRecord[];
  initialCategoryFilter: CategoryKey | 'all';
  onClearInitialCategory: () => void;
  onAddTransaction: (type?: TransactionType) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onDeleteTransaction: (tx: TransactionRecord) => void;
}

export function TransactionsView({
  selectedMonth,
  allTransactions,
  initialCategoryFilter,
  onClearInitialCategory,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: TransactionsViewProps) {
  const [scope, setScope] = useState<'month' | 'all'>('month');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryKey | 'all'>(initialCategoryFilter);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (initialCategoryFilter !== 'all') {
      setCategoryFilter(initialCategoryFilter);
      setTypeFilter('expense');
      onClearInitialCategory();
    }
  }, [initialCategoryFilter, onClearInitialCategory]);

  const categoryOptions = useMemo(() => {
    if (typeFilter === 'income') return INCOME_CATEGORIES;
    if (typeFilter === 'expense') return EXPENSE_CATEGORIES;
    return ALL_CATEGORIES;
  }, [typeFilter]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allTransactions.filter((tx) => {
      if (scope === 'month' && tx.month !== selectedMonth) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (q) {
        const catLabel = CATEGORY_MAP[tx.category]?.label.toLowerCase() ?? '';
        const pmLabel = PAYMENT_METHOD_MAP[tx.paymentMethod]?.toLowerCase() ?? '';
        const noteText = tx.note.toLowerCase();
        if (!noteText.includes(q) && !catLabel.includes(q) && !pmLabel.includes(q) && !tx.date.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [allTransactions, scope, selectedMonth, typeFilter, categoryFilter, searchQuery]);

  const summary = useMemo(() => computeMonthlySummary(filtered), [filtered]);

  const handleExportCsv = () => {
    if (filtered.length === 0) return;
    const header = ['วันที่', 'ประเภท', 'หมวดหมู่', 'รายละเอียด', 'ช่องทางชำระ', 'จำนวนเงิน (บาท)'];
    const escape = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const rows = filtered.map((tx) => [
      tx.date,
      tx.type === 'income' ? 'รายรับ' : 'รายจ่าย',
      CATEGORY_MAP[tx.category].label,
      tx.note || '',
      PAYMENT_METHOD_MAP[tx.paymentMethod],
      (tx.type === 'income' ? tx.amount : -tx.amount).toFixed(2),
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(escape).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `samud-ngern-${scope === 'month' ? selectedMonth : 'all'}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <section className="bg-white border border-[#E0E5E1] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Scope segmented switch */}
            <div className="inline-flex items-center gap-1 p-1 bg-[#EFF1EF] rounded-lg">
              <button
                type="button"
                onClick={() => setScope('month')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  scope === 'month' ? 'bg-white text-[#141A16] shadow-xs' : 'text-[#526057] hover:text-[#141A16]'
                }`}
              >
                {formatMonthLabel(selectedMonth, true)}
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  scope === 'all' ? 'bg-white text-[#141A16] shadow-xs' : 'text-[#526057] hover:text-[#141A16]'
                }`}
              >
                ทั้งหมด
              </button>
            </div>

            {/* Type segmented switch */}
            <div className="inline-flex items-center gap-1 p-1 bg-[#EFF1EF] rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('all');
                  setCategoryFilter('all');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  typeFilter === 'all' ? 'bg-white text-[#141A16] shadow-xs' : 'text-[#526057] hover:text-[#141A16]'
                }`}
              >
                ทั้งหมด
              </button>
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('income');
                  setCategoryFilter('all');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  typeFilter === 'income'
                    ? 'bg-white text-[#15803D] shadow-xs'
                    : 'text-[#526057] hover:text-[#141A16]'
                }`}
              >
                รายรับ
              </button>
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('expense');
                  setCategoryFilter('all');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  typeFilter === 'expense'
                    ? 'bg-white text-[#B91C1C] shadow-xs'
                    : 'text-[#526057] hover:text-[#141A16]'
                }`}
              >
                รายจ่าย
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-[#141A16] bg-white border border-[#E0E5E1] hover:bg-[#F6F7F6] rounded-lg transition-colors whitespace-nowrap disabled:opacity-45 self-start lg:self-auto"
          >
            <Download className="w-3.5 h-3.5" />
            ส่งออก CSV
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8 relative">
            <Search className="w-4 h-4 text-[#748379] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาจากรายละเอียด หมวดหมู่ ช่องทาง หรือวันที่..."
              className="w-full pl-9 pr-9 py-2 text-sm text-[#141A16] bg-white border border-[#E0E5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="ล้างคำค้นหา"
                className="p-1 text-[#748379] hover:text-[#141A16] absolute right-2 top-1/2 -translate-y-1/2"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="md:col-span-4">
            <select
              aria-label="กรองตามหมวดหมู่"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as CategoryKey | 'all')}
              className="w-full px-3 py-2 text-sm text-[#141A16] bg-white border border-[#E0E5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            >
              <option value="all">ทุกหมวดหมู่</option>
              {categoryOptions.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Inline filtered summary */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-[#EFF1EF] text-xs text-[#526057]">
          <span>
            พบ <strong className="font-mono tabular-nums text-[#141A16]">{filtered.length}</strong> รายการ
          </span>
          <span aria-hidden="true">·</span>
          <span>
            รายรับ{' '}
            <strong className="font-mono tabular-nums text-[#15803D]">
              {formatCurrency(summary.totalIncome)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            รายจ่าย{' '}
            <strong className="font-mono tabular-nums text-[#B91C1C]">
              {formatCurrency(summary.totalExpense)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            สุทธิ{' '}
            <strong
              className={`font-mono tabular-nums ${
                summary.balance >= 0 ? 'text-[#141A16]' : 'text-[#B91C1C]'
              }`}
            >
              {formatCurrency(summary.balance, { signed: summary.balance < 0 })}
            </strong>
          </span>
        </div>
      </section>

      {/* Ledger Table */}
      <section className="bg-white border border-[#E0E5E1] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#526057] mb-1">ไม่พบรายการที่ตรงกับเงื่อนไข</p>
            <p className="text-xs text-[#748379] mb-5">
              ลองปรับตัวกรองหมวดหมู่ ช่วงเวลา หรือบันทึกรายการใหม่
            </p>
            <button
              type="button"
              onClick={() => onAddTransaction()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              บันทึกรายการใหม่
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#E0E5E1] bg-[#FAFBFB] text-left text-xs font-medium text-[#526057]">
                  <th className="py-3 px-5 sm:px-6 whitespace-nowrap">วันที่</th>
                  <th className="py-3 px-4 whitespace-nowrap">รายการและรายละเอียด</th>
                  <th className="py-3 px-4 hidden sm:table-cell whitespace-nowrap">หมวดหมู่</th>
                  <th className="py-3 px-4 hidden md:table-cell whitespace-nowrap">ช่องทางชำระ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">จำนวนเงิน</th>
                  <th className="py-3 px-5 sm:px-6 text-right whitespace-nowrap">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF1EF]">
                {filtered.map((tx) => {
                  const cat = CATEGORY_MAP[tx.category];
                  const isIncome = tx.type === 'income';
                  return (
                    <tr key={tx.id} className="hover:bg-[#FAFBFB] transition-colors">
                      <td className="py-3 px-5 sm:px-6 font-mono tabular-nums text-xs text-[#526057] whitespace-nowrap">
                        {formatDateThai(tx.date)}
                      </td>
                      <td className="py-3 px-4 min-w-[160px]">
                        <p className="font-medium text-[#141A16] truncate max-w-[340px]">
                          {tx.note || cat.label}
                        </p>
                        <p className="text-xs text-[#748379] mt-0.5 sm:hidden">
                          {isIncome ? 'รายรับ' : 'รายจ่าย'} · {cat.shortLabel}
                        </p>
                      </td>
                      <td className="py-3 px-4 hidden sm:table-cell text-xs text-[#526057] whitespace-nowrap">
                        {isIncome ? 'รายรับ' : 'รายจ่าย'} · {cat.label}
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
