# Tablory — Phase 3: Owner Dashboard & Restaurant Analytics

**Date:** 2026-12-05
**Scope:** Upgraded `/dashboard`, `/dashboard/analytics`, and `GET /api/analytics` using Phase 2 shared primitives (`PageHeader`, `StatusBadge`, `Card`) with strict timezone & revenue data integrity. Public landing page, Phase 2 shell, auth, onboarding, Live Orders, billing, and DB schema were preserved untouched.

---

## 1. Verified Metric Definitions & Data Sources

| Metric | Definition | Source |
| --- | --- | --- |
| **Collected sales** | Sum of `Order.totalAmount` where `status != 'CANCELLED'` and `paymentStatus = 'PAID'` within the selected period. Excludes unpaid, pending, and cancelled orders. | `GET /api/analytics` |
| **Digital orders** | Count of non-cancelled `Order` records within the selected period. | `GET /api/analytics` |
| **Average paid order** | `collectedSales / paidOrdersCount` (displays `—` when `0` paid orders). | `GET /api/analytics` |
| **Occupied tables (Live)** | Count of currently `OPEN` `TableSession` records vs configured `RestaurantTable` count. Always live regardless of selected historical period. | `GET /api/analytics` |
| **Payment due (Live)** | Sum of `Order.totalAmount` on non-cancelled orders where `paymentStatus != 'PAID'`. Always live. | `GET /api/analytics` |
| **Live service queue** | Current counts of `PENDING`, `ACCEPTED`, `PREPARING`, and `READY` orders. | `GET /api/analytics` |
| **QR scans** | Count of `QRScanEvent` records (not labeled as unique visitors). | `GET /api/analytics` |

---

## 2. Query & Data Integrity Corrections (`src/app/api/analytics/route.ts`)

1. **Timezone Bug Fixed:** Replaced server-local `new Date(y, m, d)` and hardcoded `AT TIME ZONE 'UTC'` grouping with the restaurant's configured `timezone` (defaulting to `Asia/Kolkata` only when unset), ensuring today's scans and sales appear in today's bucket.
2. **Unified Server Aggregation:** Added `period` support (`today`, `yesterday`, `7d`, `30d`) alongside backward-compatible `days` (`7`, `14`, `30`), returning confirmed `sales`, live `operations`, and `recentOrders` in a single parallelized DB round-trip.

---

## 3. Operating-Mode Behavior

- **Ordering Mode (`menuMode === "ORDERING"`):** Displays Collected Sales, Digital Orders, Live Occupied Tables, Live Payment Due, Operational Attention Items (pending orders, unsettled bills, draft menu, expiring trial), Top-Selling Dishes (`DishSalesTracker`), Recent Orders (in restaurant timezone), and Live Service Queue (`65:35` layout).
- **View-Only Mode (`menuMode === "VIEW_ONLY"`):** Displays QR Scans, Menu Items, Table QR Codes, and Operating Mode; hides irrelevant sales, payment, and kitchen queue widgets.
- **First-Time Experience:** Displays a compact 3-step setup checklist (`Add or import menu items`, `Create table QR codes`, `Publish your digital menu`) that automatically hides once the restaurant has menu items and is published.

---

## 4. Modified Files

- [src/app/api/analytics/route.ts](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/api/analytics/route.ts)
- [src/app/dashboard/page.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/dashboard/page.tsx)
- [src/app/dashboard/analytics/page.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/dashboard/analytics/page.tsx)
- [PHASE_3_DASHBOARD_ANALYTICS.md](file:///d:/Personal%20projects/project/qrcode_mvp/PHASE_3_DASHBOARD_ANALYTICS.md)

---

## 5. Unresolved Blockers

- None blocking Phase 3. Dedicated Live Orders & Kitchen redesign is deferred to Phase 4 per roadmap.
