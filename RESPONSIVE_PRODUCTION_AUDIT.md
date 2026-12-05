# Tablory — Production-Grade Responsive Architecture & Visual Regression Audit

**Current Gate:** Stage A — Root-Cause Audit & Shared Responsive Design System  
**Status:** Stage A Complete — **Stopped at Stage A Approval Gate (No Stage B–F UI changes applied yet)**

---

## 1. Route Inventory

| Surface | Route(s) | Primary File(s) | Current Responsive State |
| --- | --- | --- | --- |
| Marketing Landing | `/` | `src/app/page.tsx`, `home-editorial.tsx`, `home-commercial.tsx`, `workflow-motion.tsx`, `template-showcase.tsx`, `import-live-demo.tsx` | Desktop approved; mobile has typography, pricing & duplicate-control regressions (Stage D) |
| Marketing Support | `/contact`, `/privacy`, `/cookies`, `/terms`, `/refund-policy` | `src/app/*/page.tsx`, `site-header.tsx`, `site-footer.tsx` | Shared header/footer |
| Auth & Onboarding | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/onboarding` | `auth-shell.tsx`, `onboarding/page.tsx` | `320px` padding & scroll audit queued for Stage C |
| Owner Dashboard | `/dashboard` | `src/app/dashboard/page.tsx`, `dish-sales-tracker.tsx` | Improved mobile hierarchy; `320px` KPI wrap audit queued for Stage C |
| Live Service & KDS | `/dashboard/orders` | `orders/page.tsx`, `tables-workspace.tsx`, `orders-workspace.tsx`, `kitchen-workspace.tsx`, `history-workspace.tsx` | Desktop & mobile views functional; `320px` long-ID & stress audit queued for Stage C |
| Menu Management | `/dashboard/menu` | `src/app/dashboard/menu/page.tsx` | Header action wrapping on `320px–430px` & contextual row actions queued for Stage C |
| Menu Categories | `/dashboard/categories` | `src/app/dashboard/categories/page.tsx` | Compact mobile rows present; `320px` long-name wrap audit queued for Stage C |
| Tables & QR Codes | `/dashboard/tables` | `src/app/dashboard/tables/page.tsx` | **CRITICAL:** Mobile `LIST` mode renders clipped 5-col desktop `<Table>` (Stage C) |
| Menu Appearance | `/dashboard/appearance` | `src/app/dashboard/appearance/page.tsx` | **CRITICAL:** Grid tracks lack `min-w-0`, causing horizontal preview overflow (Stage C) |
| Analytics | `/dashboard/analytics` | `src/app/dashboard/analytics/page.tsx`, `scan-trends-chart.tsx` | Chart container fixed; `<Table>` breakdown needs mobile rows (Stage C) |
| Restaurant Profile | `/dashboard/profile` | `src/app/dashboard/profile/page.tsx` | iOS-style mobile index + desktop 2-column |
| Billing | `/dashboard/billing` | `src/app/dashboard/billing/page.tsx`, `src/app/api/billing/status/route.ts` | Authoritative `resolveSubscriptionState` + `BILLING_CONFIG` |
| Settings | `/dashboard/settings` | `src/app/dashboard/settings/page.tsx` | iOS-style mobile index + desktop cards |
| Guest QR Menu | `/menu/[slug]`, `/menu/[slug]/t/[token]` | `src/components/menu/public-menu-view.tsx` | Long-name truncation, `320px` sticky filter/category bars & all 3 templates audited in Stage E |
| Super Admin | `/admin`, `/admin/restaurants`, `/admin/plans` | `src/app/admin/**/page.tsx` | Uses shared `DashboardShell` |

---

## 2. Verified Root-Cause Findings (Code-Level Inspection)

### Root Cause 1 — Tables & QR Codes Broken Mobile List View (`src/app/dashboard/tables/page.tsx`)
- **Lines:** `98–103` (defaults `viewMode` to `"LIST"` when `window.innerWidth < 768`) and `576–697` (`viewMode === "LIST"` renders a 5-column desktop `<Table>` inside `<Card className="overflow-hidden">`).
- **Mechanism:** Because mobile defaults to `LIST` mode while rendering `<Table>` (`Checkbox | Table | QR Preview | Scan count | Actions`), narrow viewports (`320px–640px`) force horizontal scrolling inside `<Card>` and clip the right-side action buttons (`PNG`, `PDF`, `Copy`, `Edit`, `Remove`).
- **Stage C Correction:** Render a dedicated mobile responsive list (`md:hidden`) with checkbox, compact tappable QR thumbnail, Table name/type, scan count, primary QR preview button, and secondary actions menu; reserve `<Table>` for `hidden md:block`.

### Root Cause 2 — Menu Appearance Mobile Live Preview Overflow (`src/app/dashboard/appearance/page.tsx`)
- **Lines:** `246` (`<div className="grid gap-6 lg:grid-cols-12">`), `249` (`lg:col-span-5` without `min-w-0`), `400` (`lg:col-span-7` without `min-w-0`), `406` (`-mx-4 ... lg:hidden overflow-hidden`), `469` (sticky Save bar at `bottom-[calc(4rem+env(safe-area-inset-bottom))]`), and `public-menu-view.tsx` lines `1226`, `1407`, `1521`, `1716`.
- **Mechanism:**
  1. Grid children (`lg:col-span-5`, `lg:col-span-7`) omit `min-w-0`, leaving CSS Grid's default `min-width: auto` intact. Any `overflow-x-auto` flex strip inside `PublicMenuView` (such as dietary pills line `1407` or category tabs line `1521`) expands the grid track's intrinsic minimum width past `320px–430px`.
  2. Negative horizontal margins (`-mx-4` in `appearance/page.tsx` and `-mx-2` on Minimal items in `public-menu-view.tsx`) bleed outside padded containers when nested inside preview wrappers.
  3. Long restaurant names inside `PublicMenuView` use `truncate` (line `1226`) instead of clean wrapping.
- **Stage C / E Correction:** Add `min-w-0 w-full max-w-full` across grid/flex preview tracks, replace `-mx-4` bleed hacks on preview wrappers with explicit bounded containers, wrap long restaurant names/addresses cleanly, and verify sticky bottom save spacing does not overlap the bottom tab bar.

### Root Cause 3 — Landing Page Visual & Typography Regressions
- **Locations:**
  - `src/components/landing/home-editorial.tsx`:
    - Line `110`: Hero H1 manually shrunk to `text-[2.1rem]` (`33.6px`) and line `117` supporting paragraph swapped (`sm:hidden` vs `hidden sm:block`).
    - Line `149`: Mobile hero trust chips trimmed differently from desktop.
    - Line `632`: Use Case H2 shrunk to `text-[1.85rem]` (`29.6px`).
  - `src/components/landing/home-commercial.tsx`:
    - Line `24`: `PricingSection` H2 shrunk to `text-[1.85rem]` and summary `<dl>` hidden on mobile (`hidden lg:block`).
    - Line `32`: Added unsupported **`"Most Popular"`** badge to Standard plan card.
    - Lines `162`: Replaced direct plan visibility on mobile with `MobilePricingSwitcher` (hiding Pay Per Use behind a tab click).
    - Line `166`: Hid `PricingCalculator` inside a collapsed `<details>` accordion on mobile.
  - `src/components/landing/import-live-demo.tsx`:
    - Lines `195` and `289`: Rendered **two `Replay` buttons** simultaneously on mobile when switching to the `Extracted Items` tab.
- **Stage D Correction:** Apply centralized fluid `clamp()` typography tokens (`--text-marketing-hero/h2/h3/price`) so headings maintain strong editorial hierarchy across `320px–2560px`; remove `"Most Popular"`; make both Standard & Pay Per Use cards and `PricingCalculator` directly discoverable on mobile without hidden tabs/accordions; remove duplicate `Replay` control in `ImportLiveDemo`.

### Root Cause 4 — Global Overflow Masking & Duplicated CSS Rules (`src/app/globals.css`)
- **Lines (prior to Stage A cleanup):** `43–70` duplicated lines `295–354` (`overscroll-behavior-y`, `touch-action`, mobile `16px` input font-size). Additionally, `html, body { overflow-x: clip; }` masks element-level overflow in visual inspection rather than catching overflowing children directly.
- **Stage A Resolution:** Deduplicated `globals.css`, defined single-source responsive tokens (`--text-*`, `--container-*`, `--radius-*`, `--touch-target-min`, `--safe-*`, `--z-*`), and documented that Playwright QA (Stage F) must inspect **element-level bounding rects (`el.getBoundingClientRect().right > innerWidth`)** rather than relying solely on `document.documentElement.scrollWidth`.

### Root Cause 5 — Touch Target & Narrow-Viewport (`320px`) Shared Component Gaps
- `src/components/ui/button.tsx`: `size="sm"` is `h-8` (`32px`) and `size="icon"` is `h-9 w-9` (`36px`) across touch viewports.
- `src/app/dashboard/menu/page.tsx`: `PageHeader` puts 3 separate buttons (`Languages`, `Import from Photo/PDF`, `Add Menu Item`) into the top header row, wrapping unevenly on `320px–390px`.
- `src/app/dashboard/analytics/page.tsx`: `Table & QR breakdown` renders a desktop `<Table>` on phones.

---

## 3. Centralized Responsive Design Tokens (`src/app/globals.css`)

| Token Group | Tokens | Definition |
| --- | --- | --- |
| Brand & Surfaces | `--background`, `--surface`, `--brand`, `--brand-hover`, `--foreground`, `--border` | `#FAF8F5`, `#FFFFFF`, `#E15A2B`, `#C94A1E`, `#18181B`, `#E7E2DD` |
| Marketing Typography | `--text-marketing-hero` | `clamp(2.25rem, 6.5vw + 0.85rem, 4.5rem)` (`36px`–`72px`) |
| Marketing Typography | `--text-marketing-h2` | `clamp(1.875rem, 3.8vw + 0.85rem, 3.25rem)` (`30px`–`52px`) |
| Marketing Typography | `--text-marketing-h3` | `clamp(1.125rem, 1.1vw + 0.85rem, 1.375rem)` (`18px`–`22px`) |
| Marketing Typography | `--text-marketing-price` | `clamp(2.375rem, 3vw + 1.25rem, 3.25rem)` (`38px`–`52px`) |
| Application Typography | `--text-app-title`, `--text-app-section` | `clamp(1.375rem, 1.2vw + 1rem, 1.875rem)`, `clamp(1.0625rem, 0.5vw + 0.92rem, 1.25rem)` |
| Containers & Radii | `--container-marketing`, `--container-app`, `--radius-control`, `--radius-card` | `80rem`, `72rem`, `0.75rem`, `1rem` |
| Touch & Safe Area | `--touch-target-min`, `--safe-top`, `--safe-bottom`, `--dashboard-mobile-header-height`, `--dashboard-mobile-nav-height` | `44px`, `env(safe-area-inset-*)`, dynamic `calc(...)` |
| Z-Index Layers | `--z-sticky`, `--z-header`, `--z-nav`, `--z-sheet`, `--z-modal`, `--z-toast` | `20`, `30`, `30`, `50`, `50`, `60` |

---

## 4. Breakpoint Strategy (`320px` → `2560px`)

| Band | Widths Covered | Layout Strategy |
| --- | --- | --- |
| Compact Mobile | `320px`, `360px` | Single-column primary content, `12px–16px` horizontal padding, full-width / stacked controls, zero desktop tables |
| Standard Mobile | `375px`, `390px`, `414px`, `430px`, `480px` | `16px–20px` horizontal padding, bottom sheets for multi-axis filters, grouped settings indexes, `44px+` touch targets |
| Large Phone / Small Tablet | `540px`, `640px`, `768px`, `820px` | `24px` padding, intentional 2-column grids where tracks fit cleanly (`minmax(0, 1fr)`) |
| Laptop / Standard Desktop | `1024px`, `1280px`, `1440px`, `1536px` | Persistent `256px` dashboard sidebar, 3-column KDS Kanban, full data tables, desktop editorial grids |
| Large / Ultrawide Desktop | `1920px`, `2560px` | Centered constrained max widths (`--container-marketing`, `--container-app`) preventing stretched line lengths |

---

## 5. Shared Component Inventory

- `PageHeader` (`src/components/ui/page-header.tsx`)
- `DashboardShell` (`src/components/layout/dashboard-shell.tsx`)
- `MobileFilterButton` & `MobileFilterSheet` (`src/components/ui/mobile-filter-sheet.tsx`)
- `Button` & `Input` (`src/components/ui/button.tsx`, `src/components/ui/input.tsx`)
- `Card`, `Dialog`, `Table`, `StatusBadge`, `Loading/Empty/Error States` (`src/components/ui/*`)
- `ScanTrendsChart` (`src/components/charts/scan-trends-chart.tsx`)
- `PwaRuntimeBridge` & `PwaInstallMenuRow` (`src/components/pwa/pwa-manager.tsx`)

---

## 6. Stage A Verification, Blockers & Approval Gate

### Modified Files in Stage A
- `src/app/globals.css` — Centralized responsive design tokens and deduplicated global mobile rules.
- `RESPONSIVE_PRODUCTION_AUDIT.md` — Comprehensive Stage A audit & architecture specification.

### Executed Checks
- `pnpm exec tsc --noEmit`: **PASSED (exit 0)**
- `pnpm lint`: **PASSED (exit 0)**

### Browser Screenshot Attempt & Blocker (Honest Reporting)
- Attempted live Chrome inspection of `http://localhost:3000` across `320px`, `390px`, and `1440px` via the `browser` subagent (`chrome_devtools` MCP).
- **Result:** **FAILED (`CHROME_CONNECTION_FAILED`)** — `C:\Users\tanuj\AppData\Local\Google\Chrome\User Data\DevToolsActivePort` not found because Chrome remote debugging (`chrome://inspect/#remote-debugging`) is not enabled in the user's running browser session.
- **Note on earlier Playwright script:** Unsandboxed Playwright execution (`BypassSandbox: true`) requires elevated command approval, which was previously declined; only sandboxed commands (`tsc`, `lint`, file inspection) ran in Stage A.

---

**STOPPING AT STAGE A GATE.**  
Once you approve Stage A (and optionally enable Chrome remote debugging at `chrome://inspect/#remote-debugging` if you want live `browser` screenshots during Stages B–F), I will proceed to **Stage B: Application shell & shared components**.
