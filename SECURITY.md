# TableFlow Security Architecture & Threat Model

TableFlow is a multi-tenant restaurant and hotel table/order management platform.
This document summarizes the security mechanisms, threat model mitigations, and operational policies enforced across the application.

---

## 1. Authentication & Session Security
- **Argon2id Password Hashing**: Passwords are saved as Argon2id hashes (memory: 64MB, time-cost: 3, parallelism: 4). Minimum password length of 10 characters is enforced by schema validation. Passwords are never logged.
- **httpOnly Cookie Storage**: JWT access tokens and rotating refresh tokens are transmitted and stored **exclusively** inside `httpOnly`, `SameSite=Lax` cookies (`Secure` in production). JavaScript running on the frontend cannot read or exfiltrate session tokens (`document.cookie` cannot access them).
- **Session Rotation & Revocation**: Refresh tokens are single-use per refresh cycle. When a refresh token is used, it is revoked and replaced with a newly generated session hash in `user_sessions`. Logout invalidates the active session hash in the database.
- **CSRF Protection**: State-changing requests (`POST`, `PATCH`, `DELETE`, `PUT`) are protected via a double-submit CSRF mechanism: the server issues a unique `tf_csrf_token` and validates that incoming requests supply the identical value in the `X-CSRF-Token` header.

---

## 2. Server-Enforced RBAC & Multi-Tenant Isolation
- **Server-Side Authorization**: Every API endpoint uses FastAPI's `require_roles([UserRole...])` dependency. Client claims or role parameters are never trusted.
  - **OWNER**: Full administrative control over restaurant settings, staff accounts, menu, tables, billing, and reports.
  - **MANAGER**: Full operational control over floor layout, menu, open orders, voids, discounts, and billing. Cannot access owner settings or delete owner accounts.
  - **WAITER**: Restricted strictly to floor overview, opening tables, adding order items, and requesting bills. Waiters receive `403 Forbidden` if attempting to void items, apply discounts, settle bills, or view financial reports.
- **Tenant Isolation**: Every database table includes `restaurant_id` with a foreign key constraint. The `get_current_user` dependency binds queries to `current_user.restaurant_id`. Cross-tenant data retrieval or modification (e.g., guessing UUIDs) returns `404 Not Found`.

---

## 3. Financial Integrity & Math Precision
- **Integer Paise Storage**: All monetary figures (prices, discounts, taxes, and bills) are stored and computed in integer paise ($1 \text{ INR} = 100 \text{ paise}$). Floating-point types (`float`, `double`, `real`) are strictly prohibited in the database schema.
- **Basis Points Rates**: GST and service charge rates are stored as basis points ($1\% = 100 \text{ bps}$, $18\% = 1800 \text{ bps}$).
- **Server-Side Recalculation**: The server calculates 100% of subtotal, discounts, taxes, and grand totals from database snapshot prices. Client-submitted prices or totals are discarded.
- **Immutable Item Snapshots**: When items are added to an order, `item_name` and `unit_price_paise` are permanently copied to `order_items`. Subsequent menu price adjustments do not alter historic orders or closed bills.

---

## 4. Input Validation & Network Hygiene
- **Strict Pydantic Validation**: All request payloads are validated with Pydantic v2 schemas enforcing bounds on coordinates, chair counts, string lengths, and basis point ranges.
- **SQL Injection Prevention**: All queries execute exclusively via parameterized SQLAlchemy ORM statements.
- **HTTP Security Headers**:
  - `Content-Security-Policy`: Restricts resource execution to trusted origins.
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY` (prevents clickjacking)
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Strict-Transport-Security` (in production)

---

## 5. Audit Logging
All high-sensitivity operations are written to the append-only `audit_log` table:
- User login events
- Staff account creations and role updates
- Table soft-deletions
- Order item voids (with mandatory human reason string)
- Bill settlements and applied discounts

---

## 6. Known Limitations & Next Steps
- **Single-Branch Model**: The current architecture isolates single restaurant tenants. Multi-branch enterprise hierarchies are out of scope for Phase 1.
- **Payment Processing**: Settle bill records payment method as a categorical label (`cash`, `upi`, `card`). Direct payment gateway integrations (Razorpay, Stripe) are scheduled for subsequent iterations.
- **Offline Level**: Level 1 PWA provides outbox caching and idempotent sync during short drops. Multi-day disconnected server cluster replication is planned for Level 2.
