# Security Specification — สมุดเงิน (ioio-2b272)

## 1. Data Invariants

1. **Strict Ownership Isolation**: Every document under `/users/{userId}`, `/users/{userId}/transactions/{transactionId}`, and `/users/{userId}/categoryBudgets/{categoryId}` belongs exclusively to the authenticated, email-verified user whose `request.auth.uid` matches `{userId}` AND the document's `uid`/`ownerId` field.
2. **PII Isolation**: User email addresses reside strictly inside `/users/{userId}`. No cross-user read or `list` permission is granted on `/users`.
3. **Master Gate Integrity**: Transactions and category budgets require the parent `/users/{userId}` document to exist upon creation and update.
4. **Immutable Lineage & Temporal Integrity**: `uid`, `ownerId`, `id`, and `createdAt` cannot be modified after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Strict Schema & Bounds**: No unknown/shadow keys are permitted (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update). Every string is bounded by `size()`, every amount is bounded numerically (`> 0 && <= 100000000` for transactions, `>= 0 && <= 100000000` for budgets), and `month` must equal the `YYYY-MM` prefix of `date`.
6. **Type/Category Consistency**: Income transactions may only use income categories; expense transactions may only use expense categories. Category budgets may only reference expense categories.
7. **Path Variable Hardening**: All single-document operations (`get`, `create`, `update`, `delete`) validate `{userId}`, `{transactionId}`, and `{categoryId}` with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Identity Spoofing on Profile Create** (`/users/victim_uid` as `attacker_uid`):
   `{ "uid": "victim_uid", "displayName": "Eve", "email": "eve@example.com", "monthlyBudget": 10000, "alertThresholdPct": 80, "currency": "THB", "createdAt": "<request.time>", "updatedAt": "<request.time>" }` -> **DENY**
2. **Shadow Field Injection on Profile Create** (`/users/userA` with extra field):
   `{ "uid": "userA", "displayName": "A", "email": "a@example.com", "monthlyBudget": 10000, "alertThresholdPct": 80, "currency": "THB", "isAdmin": true, "createdAt": "<request.time>", "updatedAt": "<request.time>" }` -> **DENY**
3. **Unverified Email Token** (write with `request.auth.token.email_verified == false`):
   Valid Transaction JSON -> **DENY**
4. **Cross-User Transaction Read / List** (query `/users/victim_uid/transactions` as `attacker_uid`):
   `get` / `list` -> **DENY**
5. **Negative / Zero Transaction Amount**:
   `{ "id": "tx1", "ownerId": "userA", "type": "expense", "amount": -500, "category": "food", "note": "Lunch", "date": "2026-12-24", "month": "2026-12", "paymentMethod": "cash", "createdAt": "<request.time>", "updatedAt": "<request.time>" }` -> **DENY**
6. **Type/Category Mismatch** (`type: "income"` with expense category `"food"`):
   `{ "id": "tx2", "ownerId": "userA", "type": "income", "amount": 500, "category": "food", "note": "Fake", "date": "2026-12-24", "month": "2026-12", "paymentMethod": "bank", "createdAt": "<request.time>", "updatedAt": "<request.time>" }` -> **DENY**
7. **Date/Month Desync** (`date: "2026-12-24"`, `month: "2025-01"`):
   `{ "id": "tx3", "ownerId": "userA", "type": "expense", "amount": 100, "category": "food", "note": "Bad month", "date": "2026-12-24", "month": "2025-01", "paymentMethod": "promptpay", "createdAt": "<request.time>", "updatedAt": "<request.time>" }` -> **DENY**
8. **Client-Forged Timestamp** (`createdAt` set to past epoch instead of `request.time`):
   `{ "id": "tx4", "ownerId": "userA", "type": "expense", "amount": 100, "category": "food", "note": "Spoof time", "date": "2026-12-24", "month": "2026-12", "paymentMethod": "cash", "createdAt": "2020-01-01T00:00:00Z", "updatedAt": "<request.time>" }` -> **DENY**
9. **Resource Poisoning via Oversized Note** (`note` length 241+ chars):
   `{ "id": "tx5", "ownerId": "userA", "type": "expense", "amount": 100, "category": "food", "note": "<250 chars>", "date": "2026-12-24", "month": "2026-12", "paymentMethod": "cash", "createdAt": "<request.time>", "updatedAt": "<request.time>" }` -> **DENY**
10. **ID Poisoning via Invalid Document ID** (`/users/userA/transactions/bad.id$with$chars`):
    Valid Transaction JSON -> **DENY**
11. **Shadow Update / Immutable Owner Tamper** (update `ownerId` or add `verified: true` on `/users/userA/transactions/tx1`):
    `{ "ownerId": "other_uid", "verified": true, "updatedAt": "<request.time>" }` -> **DENY**
12. **Income Category Used in CategoryBudget** (`/users/userA/categoryBudgets/salary`):
    `{ "category": "salary", "ownerId": "userA", "monthlyLimit": 5000, "updatedAt": "<request.time>" }` -> **DENY**
