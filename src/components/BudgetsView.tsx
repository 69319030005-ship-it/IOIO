import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Loader2, AlertTriangle, AlertCircle } from 'lucide-react';
import { EXPENSE_CATEGORIES, VALIDATION_LIMITS } from '../lib/constants';
import { formatCurrency, formatMonthLabel } from '../lib/format';
import { updateBudgetSettings, upsertCategoryBudget } from '../lib/firestoreService';
import type {
  CategoryBudget,
  ExpenseCategoryKey,
  TransactionRecord,
  UserProfile,
} from '../types';

interface BudgetsViewProps {
  uid: string;
  selectedMonth: string;
  profile: UserProfile | null;
  categoryBudgets: CategoryBudget[];
  monthTransactions: TransactionRecord[];
  onNotify: (message: string, kind?: 'success' | 'error') => void;
}

export function BudgetsView({
  uid,
  selectedMonth,
  profile,
  categoryBudgets,
  monthTransactions,
  onNotify,
}: BudgetsViewProps) {
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [monthlyBudgetInput, setMonthlyBudgetInput] = useState(
    String(profile?.monthlyBudget ?? VALIDATION_LIMITS.defaultMonthlyBudget)
  );
  const [alertThresholdPct, setAlertThresholdPct] = useState(
    profile?.alertThresholdPct ?? VALIDATION_LIMITS.defaultAlertThresholdPct
  );
  const [savingOverall, setSavingOverall] = useState(false);

  const [catInputs, setCatInputs] = useState<Record<ExpenseCategoryKey, string>>(
    {} as Record<ExpenseCategoryKey, string>
  );
  const [savingCat, setSavingCat] = useState<ExpenseCategoryKey | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setMonthlyBudgetInput(String(profile.monthlyBudget));
    setAlertThresholdPct(profile.alertThresholdPct);
  }, [profile]);

  const budgetDocMap = useMemo(() => {
    const map = new Map<ExpenseCategoryKey, CategoryBudget>();
    for (const cb of categoryBudgets) {
      map.set(cb.category, cb);
    }
    return map;
  }, [categoryBudgets]);

  useEffect(() => {
    const next = {} as Record<ExpenseCategoryKey, string>;
    for (const cat of EXPENSE_CATEGORIES) {
      const existing = budgetDocMap.get(cat.key);
      next[cat.key] = existing ? String(existing.monthlyLimit) : '';
    }
    setCatInputs(next);
  }, [budgetDocMap]);

  const spentByCategory = useMemo(() => {
    const map = new Map<ExpenseCategoryKey, number>();
    let total = 0;
    for (const tx of monthTransactions) {
      if (tx.type !== 'expense') continue;
      const key = tx.category as ExpenseCategoryKey;
      map.set(key, (map.get(key) ?? 0) + tx.amount);
      total += tx.amount;
    }
    return { map, total };
  }, [monthTransactions]);

  const handleSaveOverall = async (e: FormEvent) => {
    e.preventDefault();
    const numericBudget = monthlyBudgetInput.trim() === '' ? 0 : Number(monthlyBudgetInput);
    if (!Number.isFinite(numericBudget) || numericBudget < 0 || numericBudget > VALIDATION_LIMITS.budgetMax) {
      onNotify('กรุณากรอกงบประมาณรายเดือนให้ถูกต้อง (0 - 100,000,000)', 'error');
      return;
    }
    setSavingOverall(true);
    try {
      await updateBudgetSettings(uid, {
        displayName,
        monthlyBudget: numericBudget,
        alertThresholdPct,
      });
      onNotify('บันทึกงบประมาณและการตั้งค่าแจ้งเตือนเรียบร้อยแล้ว', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ไม่สามารถบันทึกการตั้งค่าได้';
      onNotify(msg, 'error');
    } finally {
      setSavingOverall(false);
    }
  };

  const handleSaveCategory = async (category: ExpenseCategoryKey) => {
    const raw = (catInputs[category] ?? '').trim();
    const limitVal = raw === '' ? 0 : Number(raw);
    if (!Number.isFinite(limitVal) || limitVal < 0 || limitVal > VALIDATION_LIMITS.budgetMax) {
      onNotify('จำนวนงบหมวดหมู่ไม่ถูกต้อง', 'error');
      return;
    }
    const exists = budgetDocMap.has(category);
    setSavingCat(category);
    try {
      await upsertCategoryBudget(uid, category, limitVal, exists);
      onNotify(
        limitVal === 0 ? 'ยกเลิกเพดานงบหมวดหมู่นี้แล้ว' : 'บันทึกเพดานงบหมวดหมู่เรียบร้อยแล้ว',
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ไม่สามารถบันทึกงบหมวดหมู่ได้';
      onNotify(msg, 'error');
    } finally {
      setSavingCat(null);
    }
  };

  const currentOverallLimit = profile?.monthlyBudget ?? 0;
  const overallRatio =
    currentOverallLimit > 0 ? Math.round((spentByCategory.total / currentOverallLimit) * 1000) / 10 : 0;
  const overallExceeded = currentOverallLimit > 0 && spentByCategory.total > currentOverallLimit;
  const overallNear =
    currentOverallLimit > 0 && !overallExceeded && overallRatio >= (profile?.alertThresholdPct ?? 80);

  return (
    <div className="space-y-6">
      {/* Overall Monthly Budget Card */}
      <section className="bg-white border border-[#E0E5E1] rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#EFF1EF]">
          <div>
            <h2 className="text-base font-semibold text-[#141A16]">งบประมาณรวมและเกณฑ์แจ้งเตือน</h2>
            <p className="text-xs text-[#748379] mt-0.5">
              ระบบจะแจ้งเตือนบนหน้า Dashboard ทันทีเมื่อรายจ่ายเดือน{formatMonthLabel(selectedMonth)}ถึงเกณฑ์หรือเกินงบ
            </p>
          </div>
          {currentOverallLimit > 0 && (
            <div className="text-left sm:text-right shrink-0">
              <p className="text-xs text-[#526057]">ใช้ไปแล้วในเดือนนี้</p>
              <p
                className={`text-lg font-mono tabular-nums font-semibold ${
                  overallExceeded
                    ? 'text-[#B91C1C]'
                    : overallNear
                      ? 'text-[#B45309]'
                      : 'text-[#141A16]'
                }`}
              >
                {formatCurrency(spentByCategory.total)} / {formatCurrency(currentOverallLimit)}
              </p>
            </div>
          )}
        </div>

        <form onSubmit={handleSaveOverall} className="pt-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label htmlFor="budget-display-name" className="block text-xs font-medium text-[#526057] mb-1.5">
                ชื่อแสดงในสมุดบัญชี
              </label>
              <input
                id="budget-display-name"
                type="text"
                maxLength={VALIDATION_LIMITS.displayNameMaxLength}
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm text-[#141A16] bg-white border border-[#E0E5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
              />
            </div>

            <div>
              <label htmlFor="budget-monthly-limit" className="block text-xs font-medium text-[#526057] mb-1.5">
                งบรายจ่ายต่อเดือน (บาท)
              </label>
              <input
                id="budget-monthly-limit"
                type="number"
                inputMode="decimal"
                min="0"
                max={VALIDATION_LIMITS.budgetMax}
                step="100"
                value={monthlyBudgetInput}
                onChange={(e) => setMonthlyBudgetInput(e.target.value)}
                placeholder="ใส่ 0 หากไม่จำกัดงบ"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums font-medium text-[#141A16] bg-white border border-[#E0E5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="budget-threshold" className="text-xs font-medium text-[#526057]">
                  แจ้งเตือนล่วงหน้าเมื่อใช้ถึง
                </label>
                <span className="text-xs font-mono tabular-nums font-semibold text-[#14532D]">
                  {alertThresholdPct}%
                </span>
              </div>
              <input
                id="budget-threshold"
                type="range"
                min={VALIDATION_LIMITS.alertThresholdMin}
                max={VALIDATION_LIMITS.alertThresholdMax}
                step="5"
                value={alertThresholdPct}
                onChange={(e) => setAlertThresholdPct(Number(e.target.value))}
                className="w-full accent-[#14532D] mt-2 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-[#748379] mt-1">
                <span>10%</span>
                <span>80%</span>
                <span>100%</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end pt-2">
            <button
              type="submit"
              disabled={savingOverall}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors whitespace-nowrap disabled:opacity-70"
            >
              {savingOverall ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              บันทึกการตั้งค่า
            </button>
          </div>
        </form>
      </section>

      {/* Per-Category Monthly Budgets */}
      <section className="bg-white border border-[#E0E5E1] rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#E0E5E1]">
          <h2 className="text-base font-semibold text-[#141A16]">เพดานงบประมาณรายหมวดหมู่</h2>
          <p className="text-xs text-[#748379] mt-0.5">
            กำหนดวงเงินแยกตามหมวดหมู่ (เว้นว่างหรือใส่ 0 หากไม่ต้องการแจ้งเตือนหมวดนั้น)
          </p>
        </div>

        <div className="divide-y divide-[#EFF1EF]">
          {EXPENSE_CATEGORIES.map((cat) => {
            const spent = spentByCategory.map.get(cat.key) ?? 0;
            const savedLimit = budgetDocMap.get(cat.key)?.monthlyLimit ?? 0;
            const pct = savedLimit > 0 ? Math.round((spent / savedLimit) * 1000) / 10 : 0;
            const isExceeded = savedLimit > 0 && spent > savedLimit;
            const isWarning =
              savedLimit > 0 && !isExceeded && pct >= (profile?.alertThresholdPct ?? 80);
            const isSaving = savingCat === cat.key;
            const inputValue = catInputs[cat.key] ?? '';
            const isDirty =
              (inputValue.trim() === '' ? 0 : Number(inputValue)) !== savedLimit;

            return (
              <div
                key={cat.key}
                className="px-5 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center gap-4"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                      style={{ backgroundColor: cat.color }}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-[#141A16]">{cat.label}</span>
                    {isExceeded && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C]">
                        <AlertCircle className="w-3.5 h-3.5" />
                        เกินงบ
                      </span>
                    )}
                    {isWarning && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B45309]">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        ใกล้เต็ม
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex items-center gap-3 text-xs text-[#526057]">
                    <span className="font-mono tabular-nums">
                      ใช้ไป {formatCurrency(spent)}
                      {savedLimit > 0 ? ` จาก ${formatCurrency(savedLimit)} (${pct}%)` : ''}
                    </span>
                  </div>

                  {savedLimit > 0 && (
                    <div className="mt-2 h-1.5 max-w-md bg-[#EFF1EF] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isExceeded ? 'bg-[#B91C1C]' : isWarning ? 'bg-[#D97706]' : 'bg-[#14532D]'
                        }`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max={VALIDATION_LIMITS.budgetMax}
                    step="100"
                    aria-label={`งบหมวด${cat.label}`}
                    value={inputValue}
                    onChange={(e) =>
                      setCatInputs((prev) => ({ ...prev, [cat.key]: e.target.value }))
                    }
                    placeholder="ไม่จำกัด"
                    className="w-36 px-3 py-2 text-sm font-mono tabular-nums text-right text-[#141A16] bg-white border border-[#E0E5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveCategory(cat.key)}
                    disabled={isSaving || !isDirty}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      isDirty
                        ? 'bg-[#14532D] border-[#14532D] text-white hover:bg-[#0F3F22]'
                        : 'bg-white border-[#E0E5E1] text-[#748379] cursor-default'
                    }`}
                  >
                    {isSaving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      'บันทึก'
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
