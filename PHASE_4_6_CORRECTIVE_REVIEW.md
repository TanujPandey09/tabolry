# Tablory — Phase 4 & Phase 6 Corrective UI/UX Review

**Date:** 2026-12-05

## 1. Why the Previous Implementation Failed Visual Acceptance
- **Live Orders (`/dashboard/orders`):** Previously only added a KDS toggle while leaving the default Counter view as the old full-width expanded table accordion with nested half-width order cards, duplicate Bill/WA buttons, and excessive whitespace.
- **Onboarding (`/onboarding`):** Previously kept the legacy `Restaurant → Categories → Menu Items → Tables & QR → Publish` flow, blue-gray `slate-*` styling, and a React Hook `useEffect` warning (`loadCategories`).

---

## 2. Exact Route Components Rebuilt
- [src/app/dashboard/orders/page.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/dashboard/orders/page.tsx):
  - Replaced expanded table cards with a **true Master-Detail Operational Workspace** (`lg:grid-cols-[340px_1fr] xl:grid-cols-[380px_1fr]`):
    - **Left panel (~32%):** Search input, status filters (`Live`, `New`, `Kitchen`, `Done`, `All`), channel filters (`All`, `Dine-in`, `Delivery`, `Takeaway`), compact session list showing Table #, round count, item count, timer, due/paid indicator, and running total.
    - **Right panel (~68%):** Selected session header with single consolidated `58mm/80mm` selector, `Print Bill`, and `WhatsApp` actions; flattened order rounds (`divide-y`, zero nested cards) with one primary next action + `Confirm Paid` + `Print KOT` + secondary `Decline / Cancel`; separated Running Bill & `Settle & Close` footer bar.
    - **Mobile (`< lg`):** List-to-detail navigation with `← Back` button.
    - **Kitchen Display (KDS) Tab:** High-contrast dark 3-column KDS (`New Orders`, `Confirmed · Queue`, `Preparing`) hiding payment/customer phone data.
- [src/app/onboarding/page.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/onboarding/page.tsx):
  - Rebuilt into the exact approved 5-step architecture on Warm Alabaster (`#FAF8F5`):
    1. **Step 1 — Restaurant essentials** (name, operating mode `ORDERING` vs `VIEW_ONLY`, city, phone, cuisine).
    2. **Step 2 — Build your menu** (side-by-side **Import Printed Menu** via `AiMenuImport` OR **Add Dishes Manually** with inline category creation & quick-seed).
    3. **Step 3 — Customize appearance** (`MODERN`, `CLASSIC`, `MINIMAL` template selection + brand color + live mobile preview).
    4. **Step 4 — Ordering & QR** (operating-mode-aware: View-Only skips tables/UPI; Ordering configures Table QRs + optional Merchant UPI ID).
    5. **Step 5 — Review & publish** (interactive readiness checklist with direct `"Edit"` jumps to incomplete steps, server-validated `Publish Digital Menu`, and `"Save as Draft"`).
  - Resolved the `react-hooks/exhaustive-deps` warning from the old onboarding `useEffect`.

---

## 3. Requirement Status Matrix

| Requirement | Status | Notes |
| --- | --- | --- |
| Live Orders Desktop Master-Detail (32% / 68%) | **Implemented** | `lg:grid-cols-[340px_1fr] xl:grid-cols-[380px_1fr]` |
| Live Orders Flattened Order Rounds & Single Primary Action | **Implemented** | Simple `divide-y` dividers, no card-inside-card |
| Live Orders Separated Running Bill & Settlement Bar | **Implemented** | Eligible total, Confirmed paid, Balance due, `Settle & Close` modal |
| Live Orders Mobile List-to-Detail | **Implemented** | `mobileDetailOpen` toggle with Back button |
| Kitchen Display Dedicated Dark KDS View | **Implemented** | 3 status columns, zero billing/phone clutter, `44px` buttons |
| Onboarding Restructured 5-Step Flow | **Implemented** | Essentials → Build Menu (Import + Manual) → Appearance → Ordering & QR → Publish |
| Onboarding Warm Tablory Canvas & Zero Dev Hook Warnings | **Implemented** | `#FAF8F5` canvas, `#E7E2DD` borders, clean `useEffect` |
| Authenticated Browser Screenshot Capture | **Blocked** | Headless Playwright cannot bypass NextAuth login without credentials; verified via TypeScript, ESLint, and Next.js build. |
