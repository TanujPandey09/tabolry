# Tablory — Phase 6: Restaurant Onboarding & Menu Management

**Date:** 2026-12-05
**Scope:** Standardized Phase 6 management surfaces (`Menu Categories`, `Tables & QR Codes`) onto the Phase 2 `PageHeader` primitive while preserving all existing onboarding readiness rules (Phase 1 client + server validation), AI-assisted menu import, 23-language translation manager, drag-and-drop category ordering, permanent QR URLs, and live appearance preview.

---

## 1. Verified Architecture & Workflows

- **Onboarding (`/onboarding`):** 5-step flow with persisted progress, server-enforced publish readiness (`PUBLISH_REQUIRES_MENU_ITEMS` in `PATCH /api/restaurants/current`), and `"Save as Draft"` support for incomplete setups.
- **Menu Management & AI Import (`/dashboard/menu`):** Supports manual dish creation, Half/Full variants, add-ons, image uploads, 23-language translation manager, and photo/PDF menu import with row-by-row review before saving.
- **Tables & QR Codes (`/dashboard/tables`):** Permanent table QR tokens that remain valid when dishes, prices, or appearance change; bulk PDF download (`/api/qr-codes/bulk-pdf`) and plan entitlement checks preserved.
- **Menu Appearance (`/dashboard/appearance`):** Live preview rendering the real `PublicMenuView` component with `MODERN`, `CLASSIC`, and `MINIMAL` templates.

---

## 2. Phase 6 Refinements Implemented

- **Menu Categories ([categories/page.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/dashboard/categories/page.tsx)):** Adopted shared `PageHeader` and removed 3 unused UI imports (`Card`, `CardContent`, `Badge`).
- **Tables & QR Codes ([tables/page.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/dashboard/tables/page.tsx)):** Adopted shared `PageHeader` with `Bulk PDF` secondary action and `Add Table` primary action.

---

## 3. Modified Files

- [src/app/dashboard/categories/page.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/dashboard/categories/page.tsx)
- [src/app/dashboard/tables/page.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/dashboard/tables/page.tsx)
- [PHASE_6_ONBOARDING_MENU_MANAGEMENT.md](file:///d:/Personal%20projects/project/qrcode_mvp/PHASE_6_ONBOARDING_MENU_MANAGEMENT.md)
