import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  ListOrdered,
  Target,
  Plus,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Loader2,
  Menu,
  X,
  AlertCircle,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthLedgerProvider, useAuthLedger } from './components/AuthLedgerContext';
import { SignInScreen } from './components/SignInScreen';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { BudgetsView } from './components/BudgetsView';
import { TransactionModal } from './components/TransactionModal';
import {
  formatCurrency,
  formatDateThai,
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayISO,
  shiftMonth,
} from './lib/format';
import { computeBudgetAlerts } from './lib/analytics';
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from './lib/firestoreService';
import { CATEGORY_MAP } from './lib/constants';
import type {
  AppView,
  CategoryKey,
  ExpenseCategoryKey,
  TransactionFormValues,
  TransactionRecord,
  TransactionType,
} from './types';

function WorkspaceShell() {
  const {
    user,
    authReady,
    dataLoading,
    syncError,
    profile,
    transactions,
    categoryBudgets,
    logout,
  } = useAuthLedger();

  const [view, setView] = useState<AppView>('dashboard');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalDefaultType, setModalDefaultType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<TransactionRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [categoryJump, setCategoryJump] = useState<CategoryKey | 'all'>('all');
  const [toast, setToast] = useState<{ message: string; kind: 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, kind: 'success' | 'error' = 'success') => {
    setToast({ message, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.month === selectedMonth),
    [transactions, selectedMonth]
  );

  const monthExpense = useMemo(
    () =>
      monthTransactions.reduce((sum, tx) => (tx.type === 'expense' ? sum + tx.amount : sum), 0),
    [monthTransactions]
  );

  const alerts = useMemo(
    () =>
      computeBudgetAlerts({
        monthKey: selectedMonth,
        monthExpense,
        monthlyBudget: profile?.monthlyBudget ?? 0,
        alertThresholdPct: profile?.alertThresholdPct ?? 80,
        categoryBudgets,
        monthTransactions,
      }),
    [
      selectedMonth,
      monthExpense,
      profile?.monthlyBudget,
      profile?.alertThresholdPct,
      categoryBudgets,
      monthTransactions,
    ]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F7F6] flex flex-col items-center justify-center gap-3 text-[#526057]">
        <Loader2 className="w-6 h-6 animate-spin text-[#14532D]" />
        <p className="text-sm">กำลังตรวจสอบบัญชีผู้ใช้...</p>
      </div>
    );
  }

  if (!user) {
    return <SignInScreen />;
  }

  const defaultDateForModal =
    selectedMonth === getCurrentMonthKey() ? getTodayISO() : `${selectedMonth}-01`;

  const handleOpenAdd = (type: TransactionType = 'expense') => {
    setEditingTx(null);
    setModalDefaultType(type);
    setModalOpen(true);
  };

  const handleOpenEdit = (tx: TransactionRecord) => {
    setEditingTx(tx);
    setModalDefaultType(tx.type);
    setModalOpen(true);
  };

  const handleSaveTransaction = async (
    values: TransactionFormValues,
    editingId: string | null
  ) => {
    if (editingId) {
      await updateTransaction(user.uid, editingId, values);
      showToast('อัปเดตรายการเรียบร้อยแล้ว', 'success');
    } else {
      await createTransaction(user.uid, values);
      showToast('บันทึกรายการใหม่เรียบร้อยแล้ว', 'success');
      const savedMonth = values.date.slice(0, 7);
      if (savedMonth !== selectedMonth) {
        setSelectedMonth(savedMonth);
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteTransaction(user.uid, pendingDelete.id);
      showToast('ลบรายการเรียบร้อยแล้ว', 'success');
      setPendingDelete(null);
    } catch {
      showToast('ไม่สามารถลบรายการได้ กรุณาลองอีกครั้ง', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenTransactions = (categoryFilter?: ExpenseCategoryKey) => {
    if (categoryFilter) {
      setCategoryJump(categoryFilter);
    }
    setView('transactions');
  };

  const navItems: { id: AppView; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'dashboard', label: 'ภาพรวม', icon: LayoutDashboard },
    { id: 'transactions', label: 'รายการทั้งหมด', icon: ListOrdered },
    {
      id: 'budgets',
      label: 'งบและการแจ้งเตือน',
      icon: Target,
      count: alerts.length > 0 ? alerts.length : undefined,
    },
  ];

  const viewTitle =
    view === 'dashboard'
      ? 'ภาพรวมการเงิน'
      : view === 'transactions'
        ? 'รายการรายรับ–รายจ่าย'
        : 'งบประมาณและการแจ้งเตือน';

  const displayName = profile?.displayName || user.displayName || user.email || 'ผู้ใช้งาน';

  return (
    <div className="min-h-screen bg-[#F6F7F6] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-[248px] shrink-0 bg-white border-r border-[#E0E5E1] sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-[#EFF1EF]">
          <span className="font-display text-lg font-bold tracking-tight text-[#141A16] whitespace-nowrap">
            สมุดเงิน
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="เมนูหลัก">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#EBF3EE] text-[#14532D]'
                    : 'text-[#526057] hover:bg-[#F6F7F6] hover:text-[#141A16]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span className="text-xs font-mono tabular-nums font-semibold text-[#B91C1C]">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EFF1EF] space-y-3">
          <div className="flex items-center gap-3 min-w-0">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-[#E0E5E1] shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#EBF3EE] text-[#14532D] font-semibold text-sm flex items-center justify-center shrink-0">
                {displayName.slice(0, 1)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#141A16] truncate">{displayName}</p>
              <p className="text-xs text-[#748379] truncate">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#526057] hover:text-[#B91C1C] hover:bg-red-50 rounded-lg border border-[#E0E5E1] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex bg-[#141A16]/40 backdrop-blur-[2px]"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-[264px] max-w-[82vw] bg-white h-full flex flex-col border-r border-[#E0E5E1]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#EFF1EF] flex items-center justify-between">
              <span className="font-display text-lg font-bold tracking-tight text-[#141A16]">
                สมุดเงิน
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="ปิดเมนู"
                className="p-1.5 rounded-lg text-[#526057] hover:bg-[#EFF1EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setView(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#EBF3EE] text-[#14532D]'
                        : 'text-[#526057] hover:bg-[#F6F7F6] hover:text-[#141A16]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span className="text-xs font-mono tabular-nums font-semibold text-[#B91C1C]">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-[#EFF1EF] space-y-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#141A16] truncate">{displayName}</p>
                <p className="text-xs text-[#748379] truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#526057] hover:text-[#B91C1C] hover:bg-red-50 rounded-lg border border-[#E0E5E1] transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                ออกจากระบบ
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#F6F7F6]/95 backdrop-blur-sm border-b border-[#E0E5E1] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="เปิดเมนู"
              className="lg:hidden p-2 -ml-1 rounded-lg text-[#526057] hover:bg-white hover:text-[#141A16]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-[#141A16] truncate whitespace-nowrap">
              {viewTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Month Navigator */}
            <div className="inline-flex items-center bg-white border border-[#E0E5E1] rounded-lg">
              <button
                type="button"
                onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
                aria-label="เดือนก่อนหน้า"
                className="p-2 text-[#526057] hover:text-[#141A16] hover:bg-[#F6F7F6] rounded-l-lg transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2.5 sm:px-3 text-xs sm:text-sm font-medium text-[#141A16] whitespace-nowrap min-w-[96px] sm:min-w-[128px] text-center">
                {formatMonthLabel(selectedMonth, true)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
                aria-label="เดือนถัดไป"
                className="p-2 text-[#526057] hover:text-[#141A16] hover:bg-[#F6F7F6] rounded-r-lg transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Single Primary Action */}
            <button
              type="button"
              onClick={() => handleOpenAdd('expense')}
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">บันทึกรายการ</span>
              <span className="sm:hidden">เพิ่ม</span>
            </button>
          </div>
        </header>

        {/* Viewport Body */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {syncError && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-[#991B1B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{syncError}</span>
            </div>
          )}

          {view === 'dashboard' && (
            <DashboardView
              selectedMonth={selectedMonth}
              allTransactions={transactions}
              monthTransactions={monthTransactions}
              categoryBudgets={categoryBudgets}
              monthlyBudget={profile?.monthlyBudget ?? 0}
              alerts={alerts}
              dataLoading={dataLoading}
              onAddTransaction={handleOpenAdd}
              onEditTransaction={handleOpenEdit}
              onDeleteTransaction={(tx) => setPendingDelete(tx)}
              onOpenTransactions={handleOpenTransactions}
              onOpenBudgets={() => setView('budgets')}
            />
          )}

          {view === 'transactions' && (
            <TransactionsView
              selectedMonth={selectedMonth}
              allTransactions={transactions}
              initialCategoryFilter={categoryJump}
              onClearInitialCategory={() => setCategoryJump('all')}
              onAddTransaction={handleOpenAdd}
              onEditTransaction={handleOpenEdit}
              onDeleteTransaction={(tx) => setPendingDelete(tx)}
            />
          )}

          {view === 'budgets' && (
            <BudgetsView
              uid={user.uid}
              selectedMonth={selectedMonth}
              profile={profile}
              categoryBudgets={categoryBudgets}
              monthTransactions={monthTransactions}
              onNotify={showToast}
            />
          )}
        </main>
      </div>

      {/* Add/Edit Transaction Modal */}
      <TransactionModal
        open={modalOpen}
        editing={editingTx}
        defaultDate={defaultDateForModal}
        defaultType={modalDefaultType}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveTransaction}
      />

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141A16]/40 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setPendingDelete(null);
          }}
        >
          <div className="w-full max-w-sm bg-white border border-[#E0E5E1] rounded-xl p-6">
            <div className="flex items-center gap-3 text-[#B91C1C] mb-3">
              <Trash2 className="w-5 h-5 shrink-0" />
              <h2 className="text-base font-semibold text-[#141A16]">ยืนยันการลบรายการ</h2>
            </div>
            <p className="text-sm text-[#526057] leading-relaxed mb-5">
              ต้องการลบรายการ{' '}
              <strong className="text-[#141A16]">
                {pendingDelete.note || CATEGORY_MAP[pendingDelete.category].label}
              </strong>{' '}
              จำนวน{' '}
              <strong className="font-mono tabular-nums text-[#141A16]">
                {formatCurrency(pendingDelete.amount)}
              </strong>{' '}
              ({formatDateThai(pendingDelete.date)}) ใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium text-[#526057] hover:bg-[#EFF1EF] rounded-lg transition-colors"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleting}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg transition-colors disabled:opacity-70"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                ลบรายการ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg border text-sm shadow-sm ${
            toast.kind === 'error'
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              : 'bg-white border-[#E0E5E1] text-[#141A16]'
          }`}
        >
          {toast.kind === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthLedgerProvider>
        <WorkspaceShell />
      </AuthLedgerProvider>
    </ErrorBoundary>
  );
}
