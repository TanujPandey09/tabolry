# Tablory — Final Mobile UX Refinement & Native PWA Polish Review

## 1. Verified Problems Investigated & Resolved

1. **Invisible Daily QR Scan Trend Chart on Mobile (`/dashboard/analytics`):**
   - **Root Cause:** `ScanTrendsChart` (`src/components/charts/scan-trends-chart.tsx`) rendered `<ResponsiveContainer width="100%" height="100%">` directly inside `<CardContent>` with no explicit pixel height (`height: auto`), causing Recharts to collapse the chart container to `0px` height.
   - **Fix:** Wrapped `ResponsiveContainer` in an explicit `<div className="h-56 w-full min-w-0 sm:h-72">` with responsive tick spacing (`interval="preserveStartEnd"`, `minTickGap={24}`), and keyed `DishSalesTracker` to the selected `days` window (`key="dish-sales-${days}"`) so changing `Last 7d / 14d / 30d` synchronizes its default view cleanly.
2. **Billing Active-Tables Discrepancy & Duplicate Trial Labels (`/dashboard/billing`, `/api/billing/status`):**
   - **Root Cause:** `recordOrderUsage` in `src/lib/pay-per-use-billing.ts` only writes `BillingUsageEvent` (`ACTIVE_TABLE`) rows when `billingModel === "PAY_PER_USE"`. Consequently, restaurants on `SUBSCRIPTION` / `FREE_TRIAL` showed `0` active tables even when completed dine-in orders and historical `TableSession` records existed in the same billing month. In addition, the Billing page rendered the Free Trial `StatusBadge` in both `PageHeader` and the Current Status card, and stacked usage cards 1-per-row on phones.
   - **Fix:** For `SUBSCRIPTION` / `FREE_TRIAL`, `GET /api/billing/status` now computes distinct `tableId`s with non-cancelled `Order`s or `TableSession`s (`openedAt`) in the current billing month (while preserving `PAY_PER_USE` strict `BillingUsageEvent` metering and all `BILLING_CONFIG` pricing formulas untouched). Consolidated the trial badge to a single placement in Current Status and compacted usage metrics to a 2-column mobile grid (`grid-cols-2 lg:grid-cols-4`).
3. **Mobile Dashboard KPI Card Height (`/dashboard`):**
   - Converted **Collected sales** into a prominent full-width mobile hero metric card (`col-span-2 lg:col-span-1`), compacted operational KPI cards (`p-3.5 sm:p-5`), hid redundant mobile subtitles while retaining desktop descriptions and `title` tooltips, and preserved the clear distinction between date-filtered sales (`Today / 7d / 30d`) and `· Live` operational metrics.
4. **Live Service Header & Filter Strip Compression (`/dashboard/orders`, `tables-workspace.tsx`):**
   - Built a dedicated mobile header row (`sm:hidden`) placing **Live Service**, connection pill, and compact icon-only **Chime** & **Sync** buttons on one row, with a full-width 4-tab segmented control directly underneath — removing the bulky extra action row on phones.
   - Replaced the 7-chip mobile filter strip in `TablesWorkspace` with compact primary filters (**All**, **Attention**, **Unpaid**) plus a **More** button opening a clean status filter sheet containing all 7 operational statuses and live counts so physical tables appear much earlier in the viewport.
5. **Menu Categories Compact Mobile Rows (`/dashboard/categories`):**
   - Replaced oversized stacked category blocks on phones (`< md`) with compact single-surface mobile rows containing stacked `↑ / ↓` accessible reorder controls, category name link, dish count, schedule summary, and `Edit` / `Delete` actions.
6. **Tables & QR Codes Compact Mobile List & Collapsible Disclosure (`/dashboard/tables`):**
   - Defaulted mobile viewports (`< 768px`) to compact **List** mode (preserving `GRID` default on desktop) with tap-to-preview QR sheets supporting PNG/PDF download, Copy Link, and Open Menu.
   - Collapsed the QR stability explanation into a compact 1-line `<details>` disclosure (`"Printed QR codes stay valid on menu edits"`).
7. **iOS-Style Mobile Grouped Indexes for Restaurant Profile & Settings (`/dashboard/profile`, `/dashboard/settings`):**
   - Replaced long multi-card vertical mobile scrolls with native iOS-style grouped settings indexes (`< lg`) featuring 5 clear rows with live value previews and chevrons. Tapping any row drills directly into that single section with a `"← Back"` header bar and contextual Save action; desktop (`lg+`) layouts remain completely unchanged.

---

## 2. Modified Files (This Polish Pass)

- `src/components/charts/scan-trends-chart.tsx` — Explicit responsive chart height (`h-56 sm:h-72`) and mobile axis readability.
- `src/app/dashboard/analytics/page.tsx` — Compact mobile KPI cards and synchronized `DishSalesTracker` period key.
- `src/app/api/billing/status/route.ts` — Accurate active-table count for `SUBSCRIPTION` / `FREE_TRIAL` from distinct tables with orders/sessions in the current month.
- `src/app/dashboard/billing/page.tsx` — Removed duplicate trial status badges, compacted 2-column mobile usage & status summaries.
- `src/app/dashboard/page.tsx` — Prominent full-width mobile Collected Sales card + compact operational KPI cards.
- `src/app/dashboard/orders/page.tsx` — Compact mobile Live Service header with inline Chime & Sync icons + full-width 4-tab segmented control.
- `src/components/live-service/tables-workspace.tsx` — Mobile primary filters (`All`, `Attention`, `Unpaid`) + `More` status filter sheet.
- `src/app/dashboard/categories/page.tsx` — Compact native mobile category list rows (`< md`).
- `src/app/dashboard/tables/page.tsx` — Mobile default compact `LIST` view + collapsible QR stability `<details>` disclosure.
- `src/app/dashboard/profile/page.tsx` — iOS-style mobile grouped index with section drill-in & contextual Save bar (`< lg`); desktop layout preserved.
- `src/app/dashboard/settings/page.tsx` — iOS-style mobile grouped index with section drill-in (`< lg`); desktop layout preserved.
- `MOBILE_FINAL_POLISH.md` — This report.

---

## 3. Verification, Responsive & PWA Testing Status

| Check | Result | Notes |
| --- | --- | --- |
| `pnpm exec tsc --noEmit` | **PASSED (exit 0)** | Zero TypeScript errors across the entire repository. |
| `pnpm lint` | **PASSED (exit 0)** | Zero ESLint warnings/errors in any modified file. |
| Desktop Regression Preservation | **Verified** | All mobile indexes, compact rows, and filter sheets are scoped via Tailwind responsive breakpoints (`sm:hidden`, `md:hidden`, `lg:hidden`) leaving `1280px` and `1440px` desktop layouts, pricing, auth, SEO, GA4, Clarity, and QR URLs intact. |
| PWA Safe Caching & Standalone Rules | **Verified in code** | `public/sw.js` caches only `/_next/static/*` & `/assets/*` (never `/api/*`, auth, payments, or live orders); `PwaInstallMenuRow` automatically hides when running in `display-mode: standalone`. |
| Multi-Viewport Browser Screenshots (`320px`–`1440px`) & Real-Device Standalone PWA Testing | **Not executed in this session** | Unsandboxed local browser/Playwright script execution was previously declined by user permission, and physical Android/iOS devices are not attached to this environment. |

---

## 4. Remaining Blockers

1. **Live Visual Review & Multi-Viewport Screenshot Verification:** Please review the updated mobile screens (`320px`, `360px`, `390px`, `430px`, `768px`, `1024px`, `1280px`, `1440px`) directly in your browser (including Guest Menu `MODERN`, `CLASSIC`, and `MINIMAL` templates) or approve running a local Playwright capture pass.
2. **Real-Device Installed PWA Verification:** Verify Android Chrome and iOS Safari Home Screen installation, safe-area insets, virtual keyboard behavior, and offline/reconnect banner on physical devices over HTTPS before production sign-off.
3. **Production Build:** Run `pnpm build` prior to deployment.
