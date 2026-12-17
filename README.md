# ElegantSeats

> **Production-Quality Multi-Tenant Restaurant Table & Order Management Progressive Web App (PWA) with Level 1 Offline Capability, Gemini Vision Menu Import, and Real-Time Kitchen Sync.**

ElegantSeats gives restaurant owners, managers, and waitstaff a unified, real-time platform to manage floor layouts, take orders at tables, preview and settle tax-compliant bills, and track daily sales — even across intermittent connectivity drops.

---

## 🌟 Key Features

1. **Role-Based Access Control (RBAC)**:
   - **👑 Owner**: Full control over restaurant settings, tax rates, staff accounts, tables, floor layout, menu, orders, reports, and billing.
   - **💼 Manager**: Floor layout editing, menu management, order taking, quantity adjustments, item voiding (with audit log), and billing settlement.
   - **🍽️ Waiter**: High-contrast, touch-optimized floor view, quick-order menu panel, cart, and bill request. Cannot edit tables, alter prices, or void items.

2. **Floor Canvas & Visual Layout**:
   - **Visual Floor Edit Mode**: Drag-and-drop table positioning, tap-to-place on touch devices, automatic 1-cell spacing collision prevention, and one-click auto-arrange.
   - Snap-to-grid interactive floor representation showing prominent bold table numbers, chair markers, and dual-indicator statuses (**FREE**, **OCCUPIED**, **BILL REQ**).
   - Numeric fallback editor for precision touch and accessibility.
   - Responsive design tailored for 360px mobile viewports through large screens.

3. **Menu & Order Management (AI Vision + Spreadsheet Import)**:
   - **Gemini Vision AI Menu Scan**: Photograph any physical menu card and extract categories, dish names, prices, and veg/non-veg status using `gemini-3.5-flash-lite` with structured JSON output and prompt-injection guardrails.
   - **CSV / Excel Bulk Upload**: Import `.csv` or `.xlsx` menus in seconds.
   - Category tabs, instant search, veg/non-veg flags, +/- quantity controls (minimum 44px touch targets), notes per item (e.g., "less spicy"), and running cart.
   - Snapshot pricing stored in integer paise at order time to guarantee past bills never fluctuate with future price adjustments.

4. **Level 1 Offline PWA with Outbox Sync**:
   - Offline-capable app shell precached by Service Worker (`vite-plugin-pwa` + Workbox).
   - IndexedDB local storage (`Dexie.js`) for active tables, categories, items, and pending orders.
   - Outbox pattern with client-generated UUIDs and server-side idempotent sync (`/api/v1/sync`).

5. **Financial Integrity**:
   - **Zero floating-point arithmetic**: All currencies stored as integer paise (`BIGINT`), tax rates in basis points (1800 = 18.00%).
   - All subtotals, GST, service charges, discounts, and grand totals recalculated strictly on the server.
   - Printable receipt invoice with CSS print media styling.

6. **Landing Page & Live Floor Pulse**:
   - Redesigned full-bleed hero vignette with live floor pulse preview and updated AI Vision / CSV menu import feature highlights.

---

## 🚀 How to Run the Project

### Current Running Status
Both services are currently active on your machine:
- **Frontend**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **Interactive Swagger API Docs**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

---

### Manual Startup Instructions

#### Prerequisites
- Python 3.9+ (or 3.11+)
- Node.js 18+ & npm

#### 1. Backend Setup & Run
```bash
cd backend

# Create virtual environment (if not already created)
python3 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run database seed (creates demo restaurant with menu and tables)
PYTHONPATH=. python app/scripts/seed.py

# Start backend server
PYTHONPATH=. uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

#### 2. Frontend Setup & Run
```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
# (or directly: node ./node_modules/vite/bin/vite.js --port 5173)
```

Open **http://localhost:5173** in your browser.

---

## 🔑 Demo Login Credentials

The local database comes pre-seeded with the **Spice Garden** restaurant:

| Role | Email | Password | Permissions |
|------|-------|----------|-------------|
| **Owner** | `owner@tableflow.com` | `OwnerPass123!` | Full control, settings, reports, layout |
| **Manager** | `manager@tableflow.com` | `ManagerPass123!` | Floor, orders, voids, billing, reports |
| **Waiter** | `waiter@tableflow.com` | `WaiterPass123!` | Floor view, order taking, bill request |

*(The login screen also provides 1-click quick-fill buttons for each role).*

---

## 🧪 Running Automated Tests

### Backend Unit & Integration Tests (17 tests)
```bash
cd backend
PYTHONPATH=. .venv/bin/pytest -v
```
Covers:
- Argon2id password hashing and JWT cookie authentication
- Multi-tenant data isolation and cross-tenant attack prevention
- Integer paise and basis points billing math
- Full restaurant lifecycle (table creation → menu item → order → preview → discount → settle)
- Offline outbox idempotency & duplicate event rejection

### Frontend Tests
```bash
cd frontend
node ./node_modules/vitest/vitest.mjs run
```

---

## 🏗️ Architecture & Technology Stack

```
TableFlow/
├── backend/
│   ├── app/
│   │   ├── core/         # Security, JWT, Argon2id, billing calc, audit logger
│   │   ├── models/       # SQLAlchemy 2.0 async models (User, Table, Menu, Order, Bill, etc.)
│   │   ├── schemas/      # Pydantic v2 validation models
│   │   ├── routers/      # auth, tables, menu, orders, billing, reports, sync, websocket
│   │   ├── database.py   # Async database engine & session
│   │   └── main.py       # FastAPI application, CORS, CSRF, security headers
│   └── tests/            # pytest test suite
└── frontend/
    ├── src/
    │   ├── api/          # Typed API clients with CSRF double-submit protection
    │   ├── components/   # FloorCanvas, TableCard, LayoutEditor, MenuPanel, AppShell
    │   ├── db/           # Dexie.js IndexedDB schema & outbox queue
    │   ├── hooks/        # useAuth, useNetworkStatus, useRealtime, useSyncQueue
    │   ├── pages/        # LandingPage, LoginPage, FloorPage, OrdersPage, BillingPage, ReportsPage, SettingsPage
    │   └── types/        # Domain TypeScript definitions
    └── vite.config.ts    # PWA configuration with Workbox service worker caching
```

---

## 🛡️ Security Highlights
- **httpOnly, Secure Cookies**: Tokens are never stored in `localStorage` or `sessionStorage`.
- **Double-Submit CSRF**: Custom header validation on state-changing operations.
- **Tenant Isolation**: Every database query is strictly scoped by the authenticated user's `restaurant_id`.
- **Audit Logging**: Sensitive actions (voids, discounts, settlements, layout deletions) are persisted to the audit table.
