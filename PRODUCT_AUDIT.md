# Tablory — Phase 1: Product Architecture & Production Readiness Audit

**Date:** 2026-12-05
**Scope:** Authenticated owner dashboard, onboarding journey, guest-facing digital menus, billing/subscription flows, transactional emails, and operational APIs. Public landing page (`/`) is approved and excluded from modifications.

---

## 1. Current Route Inventory (30 App Routes)

| Group | Routes |
| --- | --- |
| **Public Marketing & Legal** | `/`, `/contact`, `/terms`, `/privacy`, `/cookies`, `/refund-policy` |
| **Authentication** | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` |
| **Onboarding** | `/onboarding` |
| **Owner Dashboard** | `/dashboard`, `/dashboard/orders`, `/dashboard/tables`, `/dashboard/menu`, `/dashboard/categories`, `/dashboard/appearance`, `/dashboard/analytics`, `/dashboard/billing`, `/dashboard/profile`, `/dashboard/settings` |
| **Platform Admin** | `/admin`, `/admin/plans`, `/admin/restaurants` |
| **Guest Digital Menus** | `/menu/[slug]`, `/menu/[slug]/t/[token]` |
| **Internal Preview** | `/motion-preview`, `/motion-preview/suite`, `/motion-preview/workflow` |

---

## 2. Existing Component Architecture

- **Brand Foundation:** Warm Alabaster `#FAF8F5`, Terracotta Flame `#E15A2B` (`#C94A1E` hover), Obsidian `#18181B`, White `#FFFFFF`, `Plus Jakarta Sans`, `Playfair Display`, Solar Icons V2 (`src/components/ui/icons.tsx`).
- **UI Primitives (`src/components/ui/`):** `Button`, `Card`, `Input`, `PasswordInput`, `Label`, `Badge`, `EmptyState`, `ErrorState`, `PageSkeleton`, `TabloryLogo`.
- **Dashboard Shell (`src/components/dashboard/`):** Responsive sidebar + mobile header navigation with Live Orders badge, restaurant status, and notification center.
- **Guest Menu (`src/components/menu/public-menu-view.tsx`):** Supports 3 templates (`MODERN`, `CLASSIC`, `MINIMAL`), 22+ Indian languages with RTL, Half/Full variants, add-ons, View-Only vs Ordering modes, Table QR vs Online Delivery QR separation, and live 4s `tableToken` session sync.
- **Billing Source of Truth (`src/lib/billing-config.ts`):** `BILLING_CONFIG` defines 14-day free trial, Standard (`₹499/mo` or `₹4,990/yr`, 10 active tables, 500 completed orders), Pay Per Use (`₹29/active table/mo + ₹1/completed order`, `₹99` minimum before `18%` GST).

---

## 3. Verified Defects & Business Logic Inconsistencies

### Fixed in Phase 1 (P0)
1. **Duplicate & Obsolete Pricing UI in Settings (`src/app/dashboard/settings/page.tsx`):**
   - *Defect:* Settings duplicated Razorpay/LemonSqueezy subscription purchase flows and rendered legacy database plans (`Starter ₹199`, `Growth ₹399`), contradicting `/dashboard/billing` (`Standard ₹499`, `Pay Per Use ₹29/table + ₹1/order`).
   - *Fix:* Removed obsolete plan cards and duplicated checkout logic; replaced with a single **Billing & Subscription** summary card with accurate Trial vs Active status and a `Manage Billing →` link to `/dashboard/billing`.
2. **Internal Payment Credential Exposure (`src/app/dashboard/billing/page.tsx`):**
   - *Defect:* Displayed `"Razorpay is not configured yet. Add payment credentials first."` and `"Add Razorpay credentials to pay invoices..."` directly to restaurant owners.
   - *Fix:* Replaced with customer-facing messaging directing owners to contact support when online payments are unavailable.
3. **Onboarding Publish Readiness Bypass (`src/app/onboarding/page.tsx` + `src/app/api/restaurants/current/route.ts`):**
   - *Defect:* Step 5 showed `"Everything is set!"` and allowed publishing (`isPublished: true`) with `0` menu items, and `PATCH /api/restaurants/current` had no server-side menu item check.
   - *Fix:* Added server-side validation rejecting `isPublished: true` with `400` (`PUBLISH_REQUIRES_MENU_ITEMS`) when `availableMenuItemCount === 0`, updated expired-subscription error text to reference Billing, disabled Publish in Step 5 until at least 1 menu item exists, and added a `"Save as Draft"` action.

### Verified Remaining Findings (P1 / P2)
- **P1 — Design System Consistency Across Dashboard:** Older dashboard pages mix `slate-*` and `stone-*` neutrals (`bg-slate-50`, `border-slate-200`, `text-slate-900`) alongside newer `stone-*` and `#FAF8F5` surfaces.
- **P1 — Admin Plans Seed Alignment (`/admin/plans`):** Legacy `Starter`/`Growth` DB plan rows remain in the database for historical subscriptions; admin UI should clearly label archived vs active commercial plans without mutating historical records.
- **P2 — Internal Preview Routes:** `/motion-preview*` routes are publicly accessible in production builds; gate behind dev-only or `robots: noindex` in a future pass.
- **P2 — Pre-existing ESLint Warnings:** 16 pre-existing unused-var / `react-hooks/exhaustive-deps` warnings remain in `onboarding/page.tsx`, `public-menu-view.tsx`, `notification-center.tsx`, `dashboard/categories/page.tsx`, `dashboard/orders/page.tsx`, `paper-import-motion.tsx`, and `validators.ts`.

---

## 4. Prioritized Roadmap (P0 / P1 / P2)

- **P0 (Completed in Phase 1):** Consolidate billing UI to `/dashboard/billing`, scrub payment credential exposure, enforce client + server onboarding publish readiness.
- **P1 (Next Phase):** Unify dashboard surfaces (`stone-*` + `#FAF8F5` + `#FFFFFF` + consistent `rounded-2xl` cards & `h-11` inputs), audit analytics timezone boundaries, and add operational E2E tests for multi-round table sessions & UPI settlement.
- **P2 (Follow-up):** Polish transactional email templates, gate `/motion-preview*`, and clear remaining ESLint warnings.

---

## 5. Shared Component Improvement Plan

1. **Neutral Token Consolidation:** Standardize `slate-*` → `stone-*` across `Card`, `Input`, `Badge`, `EmptyState`, and dashboard pages to match `#FAF8F5` / `#18181B`.
2. **Page Header Primitive:** Introduce a shared `DashboardPageHeader` (`title`, `description`, `actions`) so desktop and mobile headers align identically across all 10 dashboard routes.
3. **Status Pill Primitive:** Consolidate order/table/subscription status badges (`New`, `Preparing`, `Ready`, `Paid`, `Trial`, `Active`) into one shared semantic map.

---

## 6. Recommended Page-by-Page Redesign Sequence

1. **Dashboard Shell & Navigation** (unify sidebar/mobile bar tokens)
2. **Live Orders & Table Sessions (`/dashboard/orders`)** (highest daily operational frequency)
3. **Menu & Categories (`/dashboard/menu`, `/dashboard/categories`)**
4. **Tables & QR Codes (`/dashboard/tables`)**
5. **Onboarding (`/onboarding`)**
6. **Billing & Analytics (`/dashboard/billing`, `/dashboard/analytics`)**
7. **Appearance, Profile & Settings (`/dashboard/appearance`, `/dashboard/profile`, `/dashboard/settings`)**

---

## 7. Responsive & Accessibility Findings

- Touch targets on onboarding and dashboard primary actions generally meet `44px` (`h-11`), though secondary icon buttons in table rows should be audited to `min-h-10 min-w-10`.
- Disabled email input in Settings uses `bg-slate-50`; migrate to `bg-stone-50` for contrast consistency.
- All form fields in Settings and Onboarding have explicit `<Label htmlFor>` associations.

---

## 8. Files Modified in Phase 1

- [src/app/dashboard/settings/page.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/dashboard/settings/page.tsx)
- [src/app/dashboard/billing/page.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/dashboard/billing/page.tsx)
- [src/app/onboarding/page.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/onboarding/page.tsx)
- [src/app/api/restaurants/current/route.ts](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/api/restaurants/current/route.ts)
- [PRODUCT_AUDIT.md](file:///d:/Personal%20projects/project/qrcode_mvp/PRODUCT_AUDIT.md)

---

## 9. Unresolved Blockers

- None blocking Phase 1 completion. Historical DB plan rows (`Starter`/`Growth`) were intentionally preserved untouched to protect existing subscriptions and invoices.
