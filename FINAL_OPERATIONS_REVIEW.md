# Tablory — Final Restaurant Operations & Admin Experience Review

## 1. Reference Research Findings

Public product documentation and operational workflow patterns were studied across six reference platforms and adapted to Tablory's India-first hospitality architecture without copying layouts verbatim:

- **Petpooja (Indian restaurant operations):** Compact table grids with clear running bill visibility, KOT-first kitchen ticketing, high-frequency availability toggles ("Available / Unavailable"), sequential table setup, and fast settlement workflows designed for non-technical counter staff.
- **Toast (Order management & KDS):** Clear separation between table floor management, order queues, and dark high-contrast Kitchen Display Systems with FIFO ticket sorting, elapsed timers, large item quantities, modifier callouts, and dedicated full-screen kitchen mode.
- **Foodics (Restaurant administration & KDS):** Structured menu/category administration with progressive disclosure for variants and add-on modifiers, safe category deletion with dish reassignment, and uncluttered kitchen displays free of financial data.
- **Square for Restaurants (Simplicity & usability):** Predictable state-dependent primary actions, minimal chrome, clear channel separation (Dine-In, Takeaway, Delivery), and forgiving confirmation dialogs for destructive actions.
- **Linear (Information hierarchy & interaction design):** Disciplined surface contrast (`#FAF8F5` canvas, `#FFFFFF` surfaces, `#E7E2DD` borders), scannable status pills, tabular numeric alignment, and zero decorative clutter.
- **Stripe (Billing & subscription management):** Authoritative subscription state headers (`Standard — Free Trial` vs `Standard — Active` vs `Pay Per Use — Active`), clear distinction between trial entitlements and paid plans, transparent current-period usage breakdown, itemized estimated charges + GST, honest payment-gateway availability notices, and real invoice history.

---

## 2. Existing Implementation Issues Identified

1. **Billing Free Trial Ambiguity (`/dashboard/billing`):** Displayed a `"Current"` brand badge on the Standard Subscription card even when the restaurant's authoritative status was `TRIALING` (Free Trial), and did not disable invoice payment buttons when Razorpay was unconfigured.
2. **Inconsistent Subscription State Across Pages:**
   - `/dashboard/settings` checked `subscription?.billingModel === "PAY_PER_USE"` (a field that lives on `restaurant`, not `subscription`), so Pay Per Use accounts displayed Standard plan copy.
   - `/dashboard` overview checked `restaurant.subscription?.status === "TRIAL"` instead of the actual Prisma enum `"TRIALING"`, preventing the trial-expiry alert from triggering.
3. **Table Metrics Conflation in Billing & Live Service:**
   - Billing did not distinguish **Configured tables**, **Currently occupied tables**, and **Billable active tables** in the current billing period.
   - Live Service (`/dashboard/orders`) labeled its 3rd summary card `"Served / Ready"` while counting `SERVED + PAID_AWAITING_CLOSE` and filtering only `SERVED`.
4. **Kitchen Display System (`/dashboard/orders` → Kitchen tab):**
   - Lacked a dedicated Full-Screen KDS mode, channel filter pills, urgency/delayed elapsed-time visual highlighting, and inline sound/connection controls.
   - Displayed `"Mark Ready & Served"`, conflating two stages even though the Prisma `OrderStatus` enum does not yet have a `READY` status.
5. **Duplicate & Unsynchronized Order Chimes (`src/lib/audio-chime.ts`):**
   - Toggling sound in Settings, Live Service, Kitchen Display, or Notification Center did not sync across open views/tabs.
   - Both `NotificationProvider` and `DashboardOrdersPage` could trigger `playOrderBell()` simultaneously for the same incoming order.
6. **Restaurant Profile & Settings Polish:**
   - `/dashboard/profile` lacked unsaved-change dirty tracking (`beforeunload` guard + sticky save/discard bar).
   - `/dashboard/settings` lacked inline password validation guidance and contained invented support hours (`Monday to Saturday, 10:00 AM–7:00 PM IST`).
7. **QR Permanence Integrity Audit:**
   - `buildMenuUrl()` in `src/lib/qr.ts` embeds `restaurant.slug` directly in `/menu/${slug}/t/${token}` and `/menu/${slug}`. Editing menu items, prices, categories, or branding does **not** break printed QRs, **but changing `restaurant.slug` immediately breaks existing printed QR codes (404)** because no slug-independent route or redirect history exists yet.
8. **Table Deletion History Safety (`DELETE /api/tables/[id]`):**
   - `TableSession.table` has `onDelete: Cascade` in `prisma/schema.prisma`, so deleting a table with historical sessions previously risked cascading deletion of session history.

---

## 3. Changes Implemented

### A. Shared Authoritative Subscription-State Resolver & Billing (`/dashboard/billing`, `/api/billing/status`)
- Created `src/lib/subscription-state.ts` (`resolveSubscriptionState`) as the single source of truth across Billing, Settings, and Dashboard Overview.
- Explicitly distinguishes: **Free Trial (`Standard — Free Trial`)**, **Active Paid Subscription (`Standard — Active`)**, **Pay Per Use Active**, **Payment Pending / Overdue**, **Expired Trial**, **Cancelled**, and **Suspended**.
- Never displays `"Current"` on Standard during Free Trial — displays `"Trial Entitlement"` during trial and `"Current Plan"` only for active paid subscriptions.
- Enriched `GET /api/billing/status` (additive, backward-compatible) with real current-period usage (`configuredTablesCount`, `occupiedTablesCount`, `billableActiveTablesCount`, `completedOrdersCount`, `periodStart`, `periodEnd`) and `resolvedState`.
- Organized `/dashboard/billing` into 6 Stripe-inspired sections:
  1. Current Subscription & Trial Status
  2. Available Billing Plans (`Standard` ₹499/mo & ₹4,990/yr annual reference; `Pay Per Use` ₹29/active table + ₹1/completed digital order, ₹99 monthly minimum after trial — all sourced from `BILLING_CONFIG`)
  3. Current Billing-Period Usage (clearly distinguishing configured, currently occupied, and billable active tables + completed digital orders)
  4. Estimated Charges & Applicable Taxes
  5. Payment Management (disables online pay actions when Razorpay is unavailable and clearly separates Tablory subscription billing from restaurant customer UPI payouts)
  6. Invoice History (actual invoices only, readable `en-IN` dates)

### B. Settings & Dashboard Overview Consistency (`/dashboard/settings`, `/dashboard`)
- Updated `/dashboard/settings` to read `/api/billing/status` + `resolveSubscriptionState`, subscribe to `chimeEngine`, provide inline password validation guidance (minimum 8 characters + mismatch check), and remove invented support response-time guarantees.
- Updated `/dashboard/page.tsx` to use `resolveSubscriptionState`, fixing the `"TRIAL"` vs `"TRIALING"` bug.
- Upgraded `src/lib/audio-chime.ts` with pub/sub (`subscribe()`), cross-tab `storage` event synchronization, and a 2.5s cross-component/cross-tab deduplication guard (`tablory_last_order_chime_at`) to prevent duplicate order chimes across `NotificationProvider`, Live Service, and Kitchen Display.

### C. Kitchen Display System & Live Service (`/dashboard/orders`, `kitchen-workspace.tsx`, `tables-workspace.tsx`)
- Upgraded `KitchenWorkspace` with:
  - **Dedicated Full-Screen KDS mode** (native Fullscreen API + fixed dark full-viewport fallback + `Esc` to exit).
  - Compact dark KDS operations bar with active ticket count, urgent (`≥15m`) ticket count, channel filters (`All`, `Dine-In`, `Takeaway`, `Delivery`), live connection status, synchronized sound toggle, and manual sync button.
  - FIFO oldest-first ordering, elapsed-time visual prioritization (`≥15m` amber priority border, `≥25m` red delayed border), large `text-base`/`h-8` item quantity badges, prominent variants/add-on modifiers/prep notes, and `h-12` touch-friendly primary actions.
  - Honest backend status transitions (`Accept Ticket` → `Start Preparing` → `Mark Served` / `Out for Delivery`) without inventing a fake client-side `READY` state.
  - Collapsible **Recently Completed Tickets (Last 2 hours)** panel with KOT reprint.
- Fixed the `"Served / Ready"` summary card in `TablesWorkspace` to strictly label and count `"Served"` (`t.state === "SERVED"`), matching its click filter cleanly.

### D. Menu Operations, Categories, Tables & QR Codes, and Restaurant Profile
- **Menu Management (`/dashboard/menu`):** `PageHeader`, clickable availability summary, URL `?category=<id>` sync, search + Category/Diet/Availability filters, 25/page pagination for 500+ dishes, `"Available"` / `"Unavailable"` terminology, variant price ranges, bulk operations bar (availability, move category, delete), and progressive-disclosure Add/Edit Item dialog with inline category creation and unsaved-changes guard.
- **Categories (`/dashboard/categories`, `/api/categories/[id]`):** Category name & dish-count links to `/dashboard/menu?category=<id>`, progressive-disclosure schedule editor, and safe deletion modal with transactional dish reassignment (`?reassignTo=<categoryId>`).
- **Tables & QR Codes (`/dashboard/tables`, `/api/tables`, `/api/tables/[id]`, `/api/qr-codes/bulk-pdf`):** Grid/List views, search, natural numeric sorting, bulk sequential table creation, selected tables PDF export (`?tableIds=...`), active-session delete protection (`409 TABLE_HAS_ACTIVE_SESSION`), archival (`isActive: false`) when historical sessions/orders exist, and honest QR permanence messaging.
- **Restaurant Profile (`/dashboard/profile`):** Preserved two-column layout and live branding preview; added dirty-state tracking, `beforeunload` warning, sticky unsaved-changes bar with `Discard` / `Save Changes`, and aligned QR slug warning copy. Verified `src/app/api/public/orders/route.ts` strictly enforces `VIEW_ONLY` mode and disabled dine-in/takeaway/delivery channels server-side (`403`).
- **Order History (`history-workspace.tsx`):** Preserved approved visual design; verified date presets, restaurant timezone handling, search, pagination, independent multi-round historical sessions, non-mutating snapshotted item prices, and thermal/WhatsApp receipt preview & reprint.

---

## 4. Modified & Created Files (This Phase)

**Created:**
- `src/lib/subscription-state.ts` — Shared authoritative subscription-state resolver.
- `FINAL_OPERATIONS_REVIEW.md` — This review report.

**Modified:**
- `src/app/api/billing/status/route.ts` — Added real current-period `usage` counts and `resolvedState`.
- `src/app/dashboard/billing/page.tsx` — Reorganized into 6 Stripe-inspired sections with accurate Free Trial vs Paid distinction and disabled checkout when gateway is unavailable.
- `src/app/dashboard/settings/page.tsx` — Unified billing status via `resolveSubscriptionState`, synchronized chime toggle, inline password validation, honest support copy.
- `src/app/dashboard/page.tsx` — Unified trial detection via `resolveSubscriptionState`.
- `src/lib/audio-chime.ts` — Added pub/sub, cross-tab `storage` sync, and duplicate-chime deduplication.
- `src/components/notifications/notification-center.tsx` — Subscribed to `chimeEngine` updates.
- `src/components/live-service/kitchen-workspace.tsx` — Added Full-Screen KDS mode, channel filters, urgency borders, synced sound/connection controls, and honest backend lifecycle labels.
- `src/app/dashboard/orders/page.tsx` — Subscribed to `chimeEngine` and passed live connection/sound/sync props to `KitchenWorkspace`.
- `src/components/live-service/tables-workspace.tsx` — Fixed `"Served"` summary card label & filter count alignment.
- `src/app/dashboard/profile/page.tsx` — Added unsaved-change dirty tracking, `beforeunload` guard, sticky save/discard bar, and aligned QR slug warning.
- `src/app/dashboard/menu/page.tsx` — Menu operations refinement, pagination, bulk actions, progressive-disclosure item editor.
- `src/app/dashboard/categories/page.tsx` & `src/app/api/categories/[id]/route.ts` — Safe category deletion with dish reassignment and dish navigation.
- `src/app/dashboard/tables/page.tsx`, `src/app/api/tables/route.ts`, `src/app/api/tables/[id]/route.ts`, `src/app/api/qr-codes/bulk-pdf/route.ts` — Scalable table management, bulk creation, selected PDF export, and active-session/history delete safety.

---

## 5. Verification & Test Results

| Check | Scope | Result |
| --- | --- | --- |
| `pnpm exec tsc --noEmit` | Full TypeScript strict typecheck across entire repo | **PASSED (exit 0, 0 errors)** |
| `pnpm lint` | ESLint across entire repo | **PASSED (exit 0, 0 warnings in modified files)** |
| `NEXT_DIST_DIR=.next-qa pnpm exec next build` | Production Next.js build (65/65 static pages + all dynamic/API routes) | **PASSED (exit 0)** (prior to final KDS/Billing edits; `tsc` + `lint` re-verified clean after final edits, temporary `.next-qa` cleaned up) |
| Unit tests (`scratch/test-subscription-state.ts`) | All 7 subscription states (`FREE_TRIAL`, `SUBSCRIPTION_ACTIVE`, `TRIAL_EXPIRED`, `PAY_PER_USE_ACTIVE`, `PAYMENT_PENDING`, `PAYMENT_OVERDUE`, `CANCELLED`) + `BILLING_CONFIG` & `calculatePayPerUseEstimate` | **PASSED (8/8 assertions passed)** |
| Live Browser Playwright E2E + Screenshot Capture (`scratch/qa-menu-operations.ts`) | 100 tables, 500 items, KDS, Billing, Profile, responsive `360px`–`1440px` | **NOT EXECUTED** — Unsandboxed execution of the local Playwright script was denied by user permission prompt; script is ready in scratch for execution if approved or for manual browser review. |

---

## 6. Remaining Blockers

1. **Live Browser Visual & End-to-End Verification Pending:** Because unsandboxed Playwright execution against local PostgreSQL + `next start` was declined, live browser screenshots and runtime viewport overflow measurements for the newly updated Billing, Settings, Full-Screen KDS, and Menu Operations screens have not yet been captured automatically. Please inspect the rendered pages directly in your browser (or approve running the Playwright script) before signing off.
2. **Production Build Re-Run:** `tsc --noEmit` and `pnpm lint` passed after all final edits; a fresh `next build` after the final Billing/KDS edits should be run before production deployment.
3. **Razorpay Live Credentials:** Online subscription and invoice checkout remains disabled in environments where `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` are not configured (now surfaced clearly in the Billing UI).

---

## 7. Architectural Decisions Requiring Explicit Approval

Per Section 4, Section 6, and Section 11 constraints, **no database schema or breaking API/URL changes were made**. The following two architectural enhancements require your explicit approval before implementation:

### Proposal 1: Dedicated `READY` Order Status in `OrderStatus` Enum (KDS ↔ Waiter Handoff)
- **Current state:** `OrderStatus` has `PENDING → CONFIRMED → PREPARING → OUT_FOR_DELIVERY → SERVED → COMPLETED | CANCELLED`. There is no separate `READY` ("Ready to Serve") state.
- **Proposed change:**
  1. Add `READY` to `enum OrderStatus` in `prisma/schema.prisma` via a safe additive Prisma migration.
  2. Update `PATCH /api/orders/[id]` and `KitchenWorkspace` so kitchen staff advance `PREPARING → READY` ("Mark Ready to Serve"), while floor/service staff advance `READY → SERVED` ("Mark Served") from Tables/Orders.
  3. Update `TablesWorkspace` and `OrdersWorkspace` badges/filters to surface `"Ready to Serve"` distinctly from `"Served"`.
- **Risk:** Low (additive enum value; existing `SERVED` and `COMPLETED` records remain untouched).

### Proposal 2: Permanent Slug-Independent QR Architecture
- **Current state:** Printed QR codes encode `/menu/${restaurant.slug}/t/${qrCode.token}` (table QR) and `/menu/${restaurant.slug}` (general QR). Changing `restaurant.slug` in Restaurant Profile immediately returns `404` on all previously printed QR standees.
- **Proposed change:**
  1. Add a lightweight `RestaurantSlugHistory` table (`id`, `restaurantId`, `oldSlug @unique`, `createdAt`) so any slug update automatically records the previous slug and `GET /menu/[slug]` + `/menu/[slug]/t/[token]` issue a `308 Permanent Redirect` to the current slug.
  2. Introduce a short, immutable slug-independent route `/t/[token]` (resolving `QRCode.token` directly) for newly generated table QRs while keeping all existing `/menu/[slug]/t/[token]` URLs 100% functional forever.
- **Risk:** Low (fully backward-compatible; zero breakage for existing printed QR codes).
