import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  EXPENSE_CATEGORY_KEYS,
  INCOME_CATEGORY_KEYS,
  PAYMENT_METHODS,
  VALIDATION_LIMITS,
} from './constants';
import { db, handleFirestoreError, OperationType } from './firebase';
import { generateSafeId, getTodayISO } from './format';
import type {
  CategoryBudget,
  CategoryKey,
  ExpenseCategoryKey,
  PaymentMethodKey,
  TransactionFormValues,
  TransactionRecord,
  TransactionType,
  UserProfile,
} from '../types';

const ALLOWED_PAYMENT_KEYS = PAYMENT_METHODS.map((p) => p.key);

export function sanitizeDisplayName(raw: string | null | undefined, email: string): string {
  const fallback = email.split('@')[0] || 'ผู้ใช้งาน';
  const cleaned = (raw ?? fallback).trim().replace(/\s+/g, ' ');
  const sliced = cleaned.slice(0, VALIDATION_LIMITS.displayNameMaxLength);
  return sliced.length >= VALIDATION_LIMITS.displayNameMinLength ? sliced : 'ผู้ใช้งาน';
}

export function validateId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= VALIDATION_LIMITS.idMaxLength &&
    VALIDATION_LIMITS.idPattern.test(id)
  );
}

export function validateTransactionInput(
  values: TransactionFormValues
): { ok: true; data: { type: TransactionType; amount: number; category: CategoryKey; note: string; date: string; month: string; paymentMethod: PaymentMethodKey } } | { ok: false; error: string } {
  const type: TransactionType = values.type === 'income' ? 'income' : 'expense';
  const parsedAmount = Number(values.amount);
  const roundedAmount = Math.round(parsedAmount * 100) / 100;

  if (!Number.isFinite(roundedAmount) || roundedAmount < VALIDATION_LIMITS.amountMin) {
    return { ok: false, error: 'กรุณากรอกจำนวนเงินให้มากกว่า 0 บาท' };
  }
  if (roundedAmount > VALIDATION_LIMITS.amountMax) {
    return { ok: false, error: 'จำนวนเงินต้องไม่เกิน 100,000,000 บาท' };
  }

  const validCategories: readonly string[] =
    type === 'income' ? INCOME_CATEGORY_KEYS : EXPENSE_CATEGORY_KEYS;
  if (!validCategories.includes(values.category)) {
    return { ok: false, error: 'หมวดหมู่ไม่ตรงกับประเภทรายการ' };
  }

  const note = values.note.trim().slice(0, VALIDATION_LIMITS.noteMaxLength);
  const date = (values.date || getTodayISO()).trim();
  if (!VALIDATION_LIMITS.datePattern.test(date)) {
    return { ok: false, error: 'รูปแบบวันที่ไม่ถูกต้อง (YYYY-MM-DD)' };
  }
  const month = date.slice(0, 7);
  if (!VALIDATION_LIMITS.monthPattern.test(month)) {
    return { ok: false, error: 'รูปแบบเดือนไม่ถูกต้อง' };
  }

  if (!ALLOWED_PAYMENT_KEYS.includes(values.paymentMethod)) {
    return { ok: false, error: 'ช่องทางการชำระเงินไม่ถูกต้อง' };
  }

  return {
    ok: true,
    data: {
      type,
      amount: roundedAmount,
      category: values.category,
      note,
      date,
      month,
      paymentMethod: values.paymentMethod,
    },
  };
}

export async function ensureUserProfile(params: {
  uid: string;
  displayName: string | null;
  email: string;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  const ref = doc(db, 'users', params.uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const safeName = sanitizeDisplayName(params.displayName, params.email);
    const safeEmail = params.email.trim().slice(0, VALIDATION_LIMITS.emailMaxLength);

    await setDoc(ref, {
      uid: params.uid,
      displayName: safeName,
      email: safeEmail,
      monthlyBudget: VALIDATION_LIMITS.defaultMonthlyBudget,
      alertThresholdPct: VALIDATION_LIMITS.defaultAlertThresholdPct,
      currency: 'THB',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      uid: params.uid,
      displayName: safeName,
      email: safeEmail,
      monthlyBudget: VALIDATION_LIMITS.defaultMonthlyBudget,
      alertThresholdPct: VALIDATION_LIMITS.defaultAlertThresholdPct,
      currency: 'THB',
      createdAt: null,
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as UserProfile);
      } else {
        onData(null);
      }
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeTransactions(
  uid: string,
  onData: (items: TransactionRecord[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/transactions`;
  const q = query(
    collection(db, 'users', uid, 'transactions'),
    where('ownerId', '==', uid),
    limit(500)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: TransactionRecord[] = snapshot.docs.map((d) => d.data() as TransactionRecord);
      // Sort client-side to avoid requiring a composite index
      items.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        const aSec = a.createdAt?.toMillis?.() ?? 0;
        const bSec = b.createdAt?.toMillis?.() ?? 0;
        return bSec - aSec;
      });
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeCategoryBudgets(
  uid: string,
  onData: (budgets: CategoryBudget[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/categoryBudgets`;
  const q = query(
    collection(db, 'users', uid, 'categoryBudgets'),
    where('ownerId', '==', uid),
    limit(20)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: CategoryBudget[] = snapshot.docs.map((d) => d.data() as CategoryBudget);
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createTransaction(
  uid: string,
  values: TransactionFormValues
): Promise<string> {
  const validated = validateTransactionInput(values);
  if (!validated.ok) {
    throw new Error(validated.error);
  }
  const id = generateSafeId('tx');
  if (!validateId(id) || !validateId(uid)) {
    throw new Error('รหัสรายการไม่ถูกต้อง');
  }
  const path = `users/${uid}/transactions/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'transactions', id), {
      id,
      ownerId: uid,
      type: validated.data.type,
      amount: validated.data.amount,
      category: validated.data.category,
      note: validated.data.note,
      date: validated.data.date,
      month: validated.data.month,
      paymentMethod: validated.data.paymentMethod,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTransaction(
  uid: string,
  txId: string,
  values: TransactionFormValues
): Promise<void> {
  const validated = validateTransactionInput(values);
  if (!validated.ok) {
    throw new Error(validated.error);
  }
  if (!validateId(txId) || !validateId(uid)) {
    throw new Error('รหัสรายการไม่ถูกต้อง');
  }
  const path = `users/${uid}/transactions/${txId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'transactions', txId), {
      type: validated.data.type,
      amount: validated.data.amount,
      category: validated.data.category,
      note: validated.data.note,
      date: validated.data.date,
      month: validated.data.month,
      paymentMethod: validated.data.paymentMethod,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTransaction(uid: string, txId: string): Promise<void> {
  if (!validateId(txId) || !validateId(uid)) {
    throw new Error('รหัสรายการไม่ถูกต้อง');
  }
  const path = `users/${uid}/transactions/${txId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'transactions', txId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateBudgetSettings(
  uid: string,
  params: {
    displayName: string;
    monthlyBudget: number;
    alertThresholdPct: number;
  }
): Promise<void> {
  const safeName = params.displayName.trim().slice(0, VALIDATION_LIMITS.displayNameMaxLength);
  if (safeName.length < VALIDATION_LIMITS.displayNameMinLength) {
    throw new Error('กรุณากรอกชื่อผู้ใช้');
  }
  const monthlyBudget = Math.round(params.monthlyBudget * 100) / 100;
  if (!Number.isFinite(monthlyBudget) || monthlyBudget < VALIDATION_LIMITS.budgetMin || monthlyBudget > VALIDATION_LIMITS.budgetMax) {
    throw new Error('งบประมาณรายเดือนต้องอยู่ระหว่าง 0 ถึง 100,000,000 บาท');
  }
  const alertThresholdPct = Math.round(params.alertThresholdPct);
  if (
    !Number.isFinite(alertThresholdPct) ||
    alertThresholdPct < VALIDATION_LIMITS.alertThresholdMin ||
    alertThresholdPct > VALIDATION_LIMITS.alertThresholdMax
  ) {
    throw new Error('เปอร์เซ็นต์แจ้งเตือนต้องอยู่ระหว่าง 10% ถึง 100%');
  }

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: safeName,
      monthlyBudget,
      alertThresholdPct,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertCategoryBudget(
  uid: string,
  category: ExpenseCategoryKey,
  monthlyLimit: number,
  exists: boolean
): Promise<void> {
  if (!EXPENSE_CATEGORY_KEYS.includes(category)) {
    throw new Error('หมวดหมู่ไม่ถูกต้อง');
  }
  const safeLimit = Math.round(monthlyLimit * 100) / 100;
  if (!Number.isFinite(safeLimit) || safeLimit < VALIDATION_LIMITS.budgetMin || safeLimit > VALIDATION_LIMITS.budgetMax) {
    throw new Error('งบหมวดหมู่ต้องอยู่ระหว่าง 0 ถึง 100,000,000 บาท');
  }
  const path = `users/${uid}/categoryBudgets/${category}`;
  const ref = doc(db, 'users', uid, 'categoryBudgets', category);

  try {
    if (safeLimit === 0) {
      if (exists) {
        await deleteDoc(ref);
      }
      return;
    }

    if (exists) {
      await updateDoc(ref, {
        monthlyLimit: safeLimit,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        category,
        ownerId: uid,
        monthlyLimit: safeLimit,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
