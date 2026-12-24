import { useEffect, useState, type FormEvent } from 'react';
import { X, Loader2, AlertCircle } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  VALIDATION_LIMITS,
} from '../lib/constants';
import { getTodayISO } from '../lib/format';
import { validateTransactionInput } from '../lib/firestoreService';
import type {
  CategoryKey,
  PaymentMethodKey,
  TransactionFormValues,
  TransactionRecord,
  TransactionType,
} from '../types';

interface TransactionModalProps {
  open: boolean;
  editing: TransactionRecord | null;
  defaultDate?: string;
  defaultType?: TransactionType;
  onClose: () => void;
  onSubmit: (values: TransactionFormValues, editingId: string | null) => Promise<void>;
}

export function TransactionModal({
  open,
  editing,
  defaultDate,
  defaultType = 'expense',
  onClose,
  onSubmit,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<CategoryKey>(
    defaultType === 'income' ? 'salary' : 'food'
  );
  const [note, setNote] = useState('');
  const [date, setDate] = useState(defaultDate || getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>('promptpay');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setType(editing.type);
      setAmount(String(editing.amount));
      setCategory(editing.category);
      setNote(editing.note);
      setDate(editing.date);
      setPaymentMethod(editing.paymentMethod);
    } else {
      setType(defaultType);
      setAmount('');
      setCategory(defaultType === 'income' ? 'salary' : 'food');
      setNote('');
      setDate(defaultDate || getTodayISO());
      setPaymentMethod('promptpay');
    }
  }, [open, editing, defaultDate, defaultType]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextList = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextList.some((c) => c.key === category)) {
      setCategory(nextList[0].key);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const values: TransactionFormValues = {
      type,
      amount,
      category,
      note,
      date,
      paymentMethod,
    };

    const validation = validateTransactionInput(values);
    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(values, editing?.id ?? null);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Missing or insufficient permissions')) {
        setError('ไม่มีสิทธิ์บันทึกข้อมูล กรุณาตรวจสอบบัญชีผู้ใช้');
      } else {
        setError(msg || 'ไม่สามารถบันทึกรายการได้ กรุณาลองอีกครั้ง');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141A16]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white border border-[#E0E5E1] rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E0E5E1]">
          <h2 id="tx-modal-title" className="text-base font-semibold text-[#141A16]">
            {editing ? 'แก้ไขรายการ' : 'บันทึกรายการใหม่'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="ปิดหน้าต่าง"
            className="p-1.5 rounded-lg text-[#526057] hover:bg-[#EFF1EF] hover:text-[#141A16] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Segmented type switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF1EF] rounded-lg">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                type === 'expense'
                  ? 'bg-white text-[#B91C1C] shadow-xs'
                  : 'text-[#526057] hover:text-[#141A16]'
              }`}
            >
              รายจ่าย
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                type === 'income'
                  ? 'bg-white text-[#15803D] shadow-xs'
                  : 'text-[#526057] hover:text-[#141A16]'
              }`}
            >
              รายรับ
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#991B1B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Amount */}
          <div>
            <label htmlFor="tx-amount" className="block text-xs font-medium text-[#526057] mb-1.5">
              จำนวนเงิน (บาท)
            </label>
            <input
              id="tx-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              max={VALIDATION_LIMITS.amountMax}
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-3.5 py-2.5 text-xl font-mono tabular-nums font-semibold text-[#141A16] bg-white border border-[#E0E5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/25 focus:border-[#14532D]"
            />
          </div>

          {/* Category */}
          <div>
            <label htmlFor="tx-category" className="block text-xs font-medium text-[#526057] mb-1.5">
              หมวดหมู่
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {categories.map((cat) => {
                const active = category === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setCategory(cat.key)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors truncate ${
                      active
                        ? 'bg-[#EBF3EE] border-[#14532D] text-[#14532D]'
                        : 'bg-white border-[#E0E5E1] text-[#526057] hover:border-[#B9C2BC] hover:text-[#141A16]'
                    }`}
                  >
                    {cat.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Payment Method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-date" className="block text-xs font-medium text-[#526057] mb-1.5">
                วันที่
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums text-[#141A16] bg-white border border-[#E0E5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/25 focus:border-[#14532D]"
              />
            </div>

            <div>
              <label htmlFor="tx-payment" className="block text-xs font-medium text-[#526057] mb-1.5">
                ช่องทางชำระเงิน
              </label>
              <select
                id="tx-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodKey)}
                className="w-full px-3 py-2.5 text-sm text-[#141A16] bg-white border border-[#E0E5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/25 focus:border-[#14532D]"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.key} value={pm.key}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Note */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="tx-note" className="text-xs font-medium text-[#526057]">
                รายละเอียด / บันทึกช่วยจำ (ไม่บังคับ)
              </label>
              <span className="text-[11px] font-mono tabular-nums text-[#748379]">
                {note.length}/{VALIDATION_LIMITS.noteMaxLength}
              </span>
            </div>
            <input
              id="tx-note"
              type="text"
              maxLength={VALIDATION_LIMITS.noteMaxLength}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={type === 'income' ? 'เช่น เงินเดือนประจำเดือน, ค่าจ้างออกแบบ' : 'เช่น ข้าวกลางวัน, ค่ากาแฟ, ค่าไฟฟ้า'}
              className="w-full px-3 py-2.5 text-sm text-[#141A16] bg-white border border-[#E0E5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]/25 focus:border-[#14532D]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E0E5E1]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 text-sm font-medium text-[#526057] hover:text-[#141A16] hover:bg-[#EFF1EF] rounded-lg transition-colors whitespace-nowrap"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors whitespace-nowrap disabled:opacity-70"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {editing ? 'บันทึกการแก้ไข' : 'บันทึกรายการ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
