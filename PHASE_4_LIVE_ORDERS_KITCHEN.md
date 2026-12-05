# Tablory — Phase 4: Live Orders, Kitchen Display & Table Operations

**Date:** 2026-12-05
**Scope:** Upgraded `/dashboard/orders` with a dedicated high-contrast **Kitchen Display (KDS)** workspace toggle alongside the existing **Counter & Tables** operational view, preserving all table-session grouping, running bill calculations, direct merchant UPI verification, 58mm/80mm thermal KOT/bill printing, WhatsApp receipts, and in-app Settle & Close dialog.

---

## 1. Operational Workflow & Architecture Assessment

- **Verified Order Lifecycle (`OrderStatus`):** `PENDING` → `CONFIRMED` → `PREPARING` → `SERVED` → `COMPLETED` (plus `OUT_FOR_DELIVERY` for delivery channels and `CANCELLED`).
- **Verified Table-Session Architecture (`TableSession`):** Server-authoritative `ACTIVE` table sessions group multiple guest rounds (`ORD-*`) under one table running bill, preserving historical item prices (`OrderItem.price`, `variantLabel`, `addonsSnapshot`) and isolating closed sessions (`CLOSED`) from subsequent guests.
- **Payment & Settlement Integrity:** Direct merchant UPI payments remain distinct from order preparation status; counter staff explicitly verify payment (`paymentStatus = 'PAID'`) and confirm session settlement via the in-app Settle & Close dialog (`PATCH /api/table-sessions/[id]`).

---

## 2. Phase 4 Improvements Implemented (`src/app/dashboard/orders/page.tsx`)

1. **Counter & Tables vs Kitchen Display (KDS) Toggle:** Added a clean top-bar workspace toggle (`Counter & Tables` / `Kitchen Display`) so kitchen tablets can run in a distraction-free high-contrast KDS mode without introducing a separate unauthenticated route.
2. **High-Contrast Dark Kitchen Display (`bg-[#18181B]`):**
   - 3 operational status columns (`New Orders` · `Confirmed · Queue` · `Preparing`) on desktop/tablet, stacking cleanly on mobile.
   - Displays Table/Channel identifier, KOT reference, live elapsed timer (`OrderTimerBadge`), large readable quantities (`×2`), variant labels, and highlighted preparation notes.
   - Hides irrelevant payment amounts, billing status, and customer phone numbers from kitchen staff.
   - Provides one `44px` (`h-11`) touch-friendly primary action (`Accept Order`, `Start Preparing`, `Mark Ready / Served`) + `KOT` print button per ticket.

---

## 3. Modified Files

- [src/app/dashboard/orders/page.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/dashboard/orders/page.tsx)
- [PHASE_4_LIVE_ORDERS_KITCHEN.md](file:///d:/Personal%20projects/project/qrcode_mvp/PHASE_4_LIVE_ORDERS_KITCHEN.md)

---

## 4. Future Enhancements Intentionally Excluded

- Split bills, table merging/transfers, inventory deduction, multi-station kitchen routing, and offline-first sync (out of scope for Tablory QR dining MVP).
