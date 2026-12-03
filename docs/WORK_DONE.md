# Tablory — Work Done

A plain-language record of **what was built, changed, and verified** in this working session versus **what remains unverified or unfinished**. Prepared Dec 03 2026.

---

## ✅ Completed & Verified Now

### Phase 1: Hybrid Subscription / Pay-Per-Use Billing

- [x] **Centralized pricing** in `src/lib/billing-config.ts` — single source for `BILLING_CONFIG`, `PUBLIC_PRICING`, `calculatePayPerUseEstimate()`, `roundMoney()`. No backend/frontend value duplication.
- [x] **Subscription defaults** — Standard plan at ₹499/month or ₹4990/year, 10 active tables, 500 completed digital orders, unlimited menus/items/QRs, advanced analytics.
- [x] **Pay-per-use defaults** — ₹29/active table/billing month, ₹1/completed digital order, ₹99 minimum monthly bill after trial, tax separate, INR.
- [x] **PAYG billing rules** — table fee charged once per unique table per period and only after a qualifying completed order (creating a table is not billable); only `OrderStatus.COMPLETED` is billable; refunds create compensating `CREDIT` events; usage events and invoices are idempotent and server-authoritative.
- [x] **Prisma billing schema** — enums `BillingModel`, `PayPerUseInvoiceStatus`, `BillingUsageEventType`; `Restaurant.billingModel`, `payPerUseRatePerTable`, `payPerUseRatePerOrder`, `payPerUseLastBilledAt`, `billingModelEffectiveAt`; `SubscriptionPlan.includedCompletedOrders`; models `BillingModelChange`, `BillingUsageEvent`, `PayPerUseInvoice`, `WebhookEvent`; extra invoice/usage columns. Schema validates and client generates.
- [x] **Additive migration** `20261202000000_add_pay_per_use_billing` created (not applied).
- [x] **Entitlements engine** `src/lib/entitlements.ts` — `getEffectiveBillingModel()`, `getRestaurantAccess()`, `getBlockingInvoice()`, `canUseFeature()`. PAYG access is checked before subscription/trial; PAYG unlocks all features; public delivery still depends on `restaurant.isDeliveryEnabled`.
- [x] **Model switching** — `PAY_PER_USE → SUBSCRIPTION` requires a live subscription; active paid subscription `→ PAY_PER_USE` rejected with `SUBSCRIPTION_STILL_ACTIVE`; `billingModelEffectiveAt` is audit-only.
- [x] **Billing APIs** — `billing/status`, `billing/model`, `billing/pay-per-use/create-order`, `billing/pay-per-use/verify`, `cron/generate-payg-invoices`, and `webhooks/razorpay` (HMAC verification, `WebhookEvent` ledger, subscription + PAYG).
- [x] **Usage hooks** — recorded on order completion/refund in `orders/[id]/route.ts`; public orders enforce entitlement gates; table/menu-item caps skipped for PAYG.
- [x] **Cache awareness** — `menu-cache.ts` caches `billingModel` and `billingModelEffectiveAt`; both menu pages gate on `getRestaurantAccess(...).allowed`.
- [x] **Dashboard billing UI** — `dashboard/billing/page.tsx` (model switch, usage, invoices, Razorpay checkout), nav entry in `dashboard/layout.tsx`, `settings` billing anchor, PAYG status + unpaid invoice count on `dashboard/page.tsx`.
- [x] **Landing / pricing** — `src/app/page.tsx` uses `BILLING_CONFIG`/`PUBLIC_PRICING` (Free Trial, Pay Per Use, Standard) with FAQ + JSON-LD; `pricing-calculator.tsx`; `vercel.json` daily cron `0 2 * * *`.
- [x] **Legal/seed/docs** — terms & refund policy updated; `prisma/seed.ts` seeds Standard ₹499/₹4990; `README.md`, `docs/PRD.md`, `docs/API.md` updated.

### Phase 2: AI Menu Import (Gemini / OpenAI)

- [x] `src/lib/ai-menu-import.ts` — Gemini/OpenAI extraction, strict-JSON prompt, magic-byte image validation (JPEG/PNG/WebP up to 5 MB), Zod normalization, max 100 items.
- [x] `src/app/api/menu-items/import-ai/route.ts` — `requireRestaurantContext()`, owner/manager role, active-subscription gate, per-restaurant rate limit (8/hour), provider selected by `AI_MENU_PROVIDER` (default `gemini`).
- [x] `src/components/menu/ai-menu-import.tsx` — upload, review, edit, and save flow (image downscaled to 1200 px).
- [x] `src/app/dashboard/menu/page.tsx` — "Import from Photo" entry point.

### Phase 3: Sarvam AI — Implemented & Build-Verified

- [x] Added `DietaryType.UNKNOWN`, `Restaurant.defaultMenuLanguage`, `CategoryTranslation`, and `MenuItemTranslation` to `prisma/schema.prisma` + additive migration `20261203000000_add_dietary_unknown_and_menu_translations` (not yet applied).
- [x] Propagated `DietaryType.UNKNOWN` through `src/lib/validators.ts`, `src/components/ui/states.tsx` (`DietaryIndicator`), `src/app/api/menu-items/route.ts`, `src/app/dashboard/menu/page.tsx`, `src/app/onboarding/page.tsx`, `src/lib/menu-cache.ts`, and `src/components/menu/public-menu-view.tsx`.
- [x] Created `src/lib/sarvam-translate.ts` — 22 scheduled Indian languages + `en-IN` (`od-IN` for Odia), Unicode script auto-detection safeguard, chunked `<1600`-char batch translation via `POST https://api.sarvam.ai/translate` (`sarvam-translate:v1`) with line-count alignment guard and per-item fallback.
- [x] Upgraded `src/lib/ai-menu-import.ts` & `src/app/api/menu-items/import-ai/route.ts` — `sarvam` primary extraction (`POST /doc-ai/v1/job/extract`, bounded polling `/status`, `/results`, `sarvam-vision`) with automatic fallback to Gemini/OpenAI and automatic regional-to-English bilingual enrichment.
- [x] Updated `src/components/menu/ai-menu-import.tsx` — detected language badge, `UNKNOWN` dietary highlight, side-by-side English + regional script review inputs, and nested translation persistence on `POST /api/categories` and `POST /api/menu-items`.
- [x] Updated `src/components/menu/public-menu-view.tsx` & `src/app/api/public/menu/[slug]/route.ts` — Step 0 billing-aware access (`getRestaurantAccess`), bilingual search, and public English ↔ regional language switcher (shown only when translations exist).

---

## 🔍 Verified vs. Unverified

| Item | Status |
|------|--------|
| `npx prisma validate` / `prisma generate` | ✅ Passed |
| `npx tsc --noEmit` | ✅ Passed |
| `pnpm lint` | ✅ Passed (pre-existing warnings only) |
| `pnpm build` | ✅ Passed |
| Local DB migrations applied | ❌ Not applied (`20261126000000_init`, `20261202000000_add_pay_per_use_billing`, `20261203000000_add_dietary_unknown_and_menu_translations`) |
| Runtime QA with real keys | ❌ Not run (Razorpay, cron, Gemini/OpenAI/Sarvam) |
| Sarvam code | ✅ Implemented & build-verified (needs `SARVAM_API_KEY` + DB migration for live QA) |
| Public-menu Step 0 fix | ✅ Applied (`api/public/menu/[slug]/route.ts`, `menu/[slug]/page.tsx`, `menu/[slug]/t/[token]/page.tsx`) |
| Commit / deploy | ❌ Not performed (per instructions) |

---

## 🗄️ Database State

- Billing migration is **additive** and derived with `prisma migrate diff`; it is written but **not applied**. User applies migrations.
- Billing APIs fail until the columns exist.
- The stale `20261126000000_init` baseline (UTF-16 BOM) and production migration path remain unresolved — do not run production migrations without approval.

---

## 📁 Files Changed This Session

- **Modified (28):** `.env.example`, `README.md`, `docs/API.md`, `docs/PRD.md`, `prisma/schema.prisma`, `prisma/seed.ts`, `src/app/api/menu-items/route.ts`, `src/app/api/orders/[id]/route.ts`, `src/app/api/orders/route.ts`, `src/app/api/public/orders/route.ts`, `src/app/api/tables/route.ts`, `src/app/api/webhooks/razorpay/route.ts`, `src/app/dashboard/{layout,page}.tsx`, `src/app/dashboard/menu/page.tsx`, `src/app/dashboard/orders/page.tsx`, `src/app/dashboard/settings/page.tsx`, `src/app/menu/[slug]/page.tsx`, `src/app/menu/[slug]/t/[token]/page.tsx`, `src/app/page.tsx`, `src/app/refund-policy/page.tsx`, `src/app/terms/page.tsx`, `src/components/menu/public-menu-view.tsx`, `src/lib/billing.ts`, `src/lib/menu-cache.ts`, `src/lib/tenant.ts`, `src/lib/validations/order.ts`, `vercel.json`.
- **New (17):** `TABLORY_PRODUCT_AUDIT.md`, `prisma/migrations/20261202000000_add_pay_per_use_billing/`, `scripts/verify-order-architecture.ts`, `src/app/api/billing/model/`, `src/app/api/billing/pay-per-use/`, `src/app/api/billing/status/`, `src/app/api/cron/`, `src/app/api/manual-orders/`, `src/app/api/menu-items/import-ai/`, `src/app/api/table-sessions/`, `src/app/dashboard/billing/`, `src/components/landing/pricing-calculator.tsx`, `src/components/menu/ai-menu-import.tsx`, `src/lib/ai-menu-import.ts`, `src/lib/billing-config.ts`, `src/lib/entitlements.ts`, `src/lib/pay-per-use-billing.ts`.

---

## ⚠️ Known Gaps & Pending Work

- **Step 0 public-menu access fix (not applied):** three subscription-only gates need billing-aware access — `src/app/api/public/menu/[slug]/route.ts` (gate ~38–46), `generateMetadata` in `src/app/menu/[slug]/page.tsx` (22–32), and the body gate (78–85). Adopted approach: query non-settled PAYG invoices only when model is `PAY_PER_USE`, then pass `{ ...restaurant, payPerUseInvoices }` and `now` into `getRestaurantAccess`. Requires adding `prisma` + `getEffectiveBillingModel` imports to the page.
- **Sarvam implementation** (extract provider, `sarvam-translate.ts`, schema/migrations for `UNKNOWN` + translations, review UI side-by-side, public language switcher) — planned, not started.
- **Ordering workstream:** session hydration after refresh/rescan, unique `Order.idempotencyKey`, enforce `enableTableOrdering`, manual staff order UI, run `scripts/verify-order-architecture.ts` (scenario A expects ₹700 vs requested ₹650), refund-after-finalization behavior.
- **Runtime QA** with live keys still required for all billing/payment/AI paths.
- Local dev server is stopped; no unit-test runner is installed.

---

## ▶️ Next Steps

1. **Apply Step 0** public-menu access patch and re-run `npx tsc --noEmit` + `pnpm lint`.
2. **Sarvam Phase 1** — `DietaryType.UNKNOWN` + translation models/migrations, propagate the type through validators, cache, and public UI.
3. **Sarvam Phase 2** — extraction provider with fallback, then translation helper + review UI + public switcher.
4. **Ordering fixes** and **runtime QA** with real credentials.


---

## Phase 1 — Core Menu & Ordering Reliability (MVP, GST Deferred)

- **Slice 1.1 — Menu Operating Modes (`VIEW_ONLY` vs `ORDERING`)**: Added `Restaurant.menuMode`, `isDineInEnabled`, and `isTakeawayEnabled` (alongside `isDeliveryEnabled`), server-side enforcement in `/api/public/orders`, owner controls in `/dashboard/profile`, and full cart/checkout hiding across Modern, Classic, and Minimal templates in `VIEW_ONLY` mode.
- **Slice 1.2 — Table Session & Running Bill Reliability**: Added partial unique index for one active `TableSession` per table, unique `(restaurantId, idempotencyKey)` duplicate-order protection, `GET /api/public/table-session` server hydration (not reliant on `sessionStorage`), and automatic running-bill recalculation on cancel/refund/close.
- **Slice 1.3 — Structured Dish Variants & Add-ons**: Added `MenuItem.servingSize/variants/modifierGroups` and immutable `OrderItem.variantLabel/basePrice/variantSnapshot/addonsSnapshot`, server-side variant & modifier pricing validation, owner `VariantModifierEditor`, guest `DishCustomizerDialog`, and kitchen display of chosen portions and add-ons.
- **Slice 1.4 — Advanced Multilingual AI Menu Import**: Added PDF (`application/pdf`, up to 10 MB) + image support to Sarvam AI extraction, multi-portion variant/add-on/serving-size extraction without hallucination, confidence pills, duplicate detection against existing menu items, and inline variant editing in `AiMenuImport`.
- **Slice 1.5 — Menu Language Manager & Guest RTL**: Added `Restaurant.publishedLanguages`, `isManual` protection, `variantsJson`/`modifiersJson` translation storage, `/api/menu-items/translate` (`GET`/`POST`/`PATCH`) with rate limiting (10/hr), `LanguageManagerDialog` for 1-click full-menu translation across 23 languages + manual editing + publish toggles, and guest `dir="rtl"` support for Urdu/Kashmiri/Sindhi with localized variant/add-on labels.


---

## Phase 2 — Restaurant Operational Features (MVP, GST Deferred)

- **Slice 2.1 — Dish Tags (`BESTSELLER`, `CHEFS_SPECIAL`, `SPICY`, `JAIN`)**: Added `MenuItem.tags String[] @default([])`, owner toggle pills in `/dashboard/menu`, and guest tag badges + quick `Bestsellers` / `Jain` filter pills across Modern, Classic, and Minimal templates.
- **Slice 2.2 — Time-Based Menus & Restaurant Timezone**: Added `Restaurant.timezone` (default `Asia/Kolkata`) and `Category.menuSection` / `availableFrom` / `availableUntil`, timezone-aware `src/lib/menu-schedule.ts` (including overnight window support), owner controls in `/dashboard/categories` and `/dashboard/profile`, guest schedule badges + out-of-hours order disabling, and server-side enforcement in `/api/public/orders`.
- **Slice 2.3 — Printable 58mm & 80mm KOT/Bills + WhatsApp Receipts**: Added `src/lib/print-receipt.ts` with 58mm/80mm thermal print layouts for KOTs, individual bills, and combined Table Session running bills, plus user-initiated `wa.me` WhatsApp receipt sharing wired into `/dashboard/orders`.

---

## Phase 3 — Landing Page & Conversion

- Added `src/components/landing/multilingual-menu-simulator.tsx` (interactive English/Hindi/Bengali/Gujarati/Tamil/Urdu RTL menu preview with live View-Only vs Table Ordering mode toggle and Half/Full portion selection).
- Added `src/components/landing/paper-to-digital-demo.tsx` (printed Hindi/English menu card to structured digital menu review demonstration).
- Added restaurant-specific use cases (Family Dine-In, Cafes/QSR, Pure Veg/Jain/Regional, Hotels/Waiter-Served) and factual Traditional Paper Menu vs Tablory comparison table in `src/app/page.tsx` while preserving existing Tablory branding, pricing calculator, and 14-day trial CTAs without unverified claims.
