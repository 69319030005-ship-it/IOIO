import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  ensureUserProfile,
  subscribeCategoryBudgets,
  subscribeTransactions,
  subscribeUserProfile,
} from '../lib/firestoreService';
import type { CategoryBudget, TransactionRecord, UserProfile } from '../types';

interface AuthLedgerContextValue {
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  dataLoading: boolean;
  syncError: string | null;
  profile: UserProfile | null;
  transactions: TransactionRecord[];
  categoryBudgets: CategoryBudget[];
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthLedgerContext = createContext<AuthLedgerContextValue | null>(null);

export function AuthLedgerProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [categoryBudgets, setCategoryBudgets] = useState<CategoryBudget[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setTransactions([]);
        setCategoryBudgets([]);
        setSyncError(null);
        setDataLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;
  const userEmail = user?.email ?? null;
  const userDisplayName = user?.displayName ?? null;

  useEffect(() => {
    if (!authReady || !uid || !userEmail) return;

    let cancelled = false;
    let unsubProfile: (() => void) | undefined;
    let unsubTransactions: (() => void) | undefined;
    let unsubBudgets: (() => void) | undefined;

    setDataLoading(true);
    setSyncError(null);

    const bootstrap = async () => {
      try {
        const ensured = await ensureUserProfile({
          uid,
          displayName: userDisplayName,
          email: userEmail,
        });
        if (cancelled) return;
        setProfile(ensured);

        let profileReady = false;
        let txReady = false;
        let budgetReady = false;
        const finishCheck = () => {
          if (profileReady && txReady && budgetReady && !cancelled) {
            setDataLoading(false);
          }
        };

        const handleSyncErr = (err: unknown) => {
          if (cancelled) return;
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('Quota exceeded')) {
            setSyncError('โควตาการใช้งาน Firestore รายวันเต็มแล้ว กรุณารอรีเซ็ตในวันถัดไป');
          } else {
            setSyncError('ไม่สามารถซิงก์ข้อมูลแบบเรียลไทม์ได้ กรุณารีเฟรชหน้าจอ');
          }
          setDataLoading(false);
        };

        unsubProfile = subscribeUserProfile(
          uid,
          (nextProfile) => {
            if (cancelled) return;
            if (nextProfile) setProfile(nextProfile);
            profileReady = true;
            finishCheck();
          },
          handleSyncErr
        );

        unsubTransactions = subscribeTransactions(
          uid,
          (items) => {
            if (cancelled) return;
            setTransactions(items);
            txReady = true;
            finishCheck();
          },
          handleSyncErr
        );

        unsubBudgets = subscribeCategoryBudgets(
          uid,
          (items) => {
            if (cancelled) return;
            setCategoryBudgets(items);
            budgetReady = true;
            finishCheck();
          },
          handleSyncErr
        );
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('Missing or insufficient permissions')) {
          setSyncError('ไม่สามารถเข้าถึงฐานข้อมูลได้ กรุณาตรวจสอบสิทธิ์ Firestore Rules');
        } else if (msg.includes('Quota exceeded')) {
          setSyncError('โควตาการใช้งาน Firestore รายวันเต็มแล้ว');
        } else {
          setSyncError('เกิดข้อผิดพลาดระหว่างเชื่อมต่อข้อมูล Firebase');
        }
        setDataLoading(false);
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
      unsubProfile?.();
      unsubTransactions?.();
      unsubBudgets?.();
    };
  }, [authReady, uid, userEmail, userDisplayName]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // Silent cancel
      } else if (code === 'auth/popup-blocked') {
        setAuthError('เบราว์เซอร์บล็อกหน้าต่างเข้าสู่ระบบ กรุณาอนุญาตป๊อปอัปแล้วลองอีกครั้ง');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('โดเมนนี้ยังไม่ได้รับอนุญาตใน Firebase Authentication');
      } else {
        setAuthError('ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาลองใหม่อีกครั้ง');
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthLedgerContextValue>(
    () => ({
      user,
      authReady,
      authLoading,
      authError,
      dataLoading,
      syncError,
      profile,
      transactions,
      categoryBudgets,
      signInWithGoogle,
      logout,
      clearAuthError,
    }),
    [
      user,
      authReady,
      authLoading,
      authError,
      dataLoading,
      syncError,
      profile,
      transactions,
      categoryBudgets,
      signInWithGoogle,
      logout,
      clearAuthError,
    ]
  );

  return <AuthLedgerContext.Provider value={value}>{children}</AuthLedgerContext.Provider>;
}

export function useAuthLedger(): AuthLedgerContextValue {
  const ctx = useContext(AuthLedgerContext);
  if (!ctx) throw new Error('useAuthLedger must be used inside AuthLedgerProvider');
  return ctx;
}
