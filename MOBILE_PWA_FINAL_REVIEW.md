# Tablory — Mobile-First Experience & PWA Redesign Review

## 1. Reference Research Findings

Publicly available mobile UX documentation and interaction patterns were studied across:

- **Shopify Mobile Admin:** Strict 4–5 destination bottom navigation bar (primary thumb-zone operational tabs + `"More"` overflow); grouped intent-based navigation lists inside `"More"` (not icon-tile grids or repeated primary destinations); minimum `44–48px` touch rows; persistent unread count badge on Orders.
- **Square POS / Petpooja / Foodics / Toast (Mobile Operations):** Compact operational floor grids/lists with single-row horizontal status filters, full-screen detail views on phones instead of side-by-side desktop master-detail panels, and phone-friendly single-stage ticket focus on Kitchen Display while reserving multi-column Kanban for tablets and wide monitors.
- **me&u & Sunday (QR Restaurant Ordering):** Minimalist, food-first mobile headers where restaurant identity and table context appear **once** cleanly, zero artificial gradient bloat when no cover photo is uploaded, sticky search/category navigation, and a persistent bottom cart bar with inline quantity/variant editing.
- **Linear & Stripe Mobile:** Clean surface hierarchy (`#FAF8F5` canvas, `#FFFFFF` surfaces, `#E7E2DD` borders), 2-line mobile transaction rows with right-aligned tabular currency, restrained brand highlights (`#E15A2B`), and zero decorative badges.
- **Apple HIG & Material Design 3 (PWA Standalone):** `viewport-fit=cover` with `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` padding so bottom navigation and sticky footers never collide with iOS Home Indicator or Android gesture bars; minimum `44×44pt` / `48×48dp` touch targets; `16px` input font-size on mobile to prevent accidental iOS Safari auto-zoom without disabling accessibility pinch-zoom.

*(Note: Proprietary logged-in screens behind paid accounts on Petpooja, Foodics, and Toast were not directly accessible; research relied on publicly documented UX patterns and official design guidelines.)*

---

## 2. Existing Mobile Problems Identified

1. **Oversized "More" Tile Grid & Repeated Navigation (`dashboard-shell.tsx`):** The mobile `"More"` bottom sheet rendered a large 2-column grid repeating all primary bottom-bar routes (`Home`, `Orders`, `Menu`, `Tables`) alongside a prominent red `Sign Out` button, and the `More` tab did not highlight as active when visiting nested secondary routes (`/dashboard/categories`, `/dashboard/appearance`, `/dashboard/analytics`, `/dashboard/profile`, `/dashboard/billing`, `/dashboard/settings`).
2. **Oversized Mobile Headers & iOS Input Auto-Zoom (`globals.css`, `page-header.tsx`):** Form inputs below `16px` triggered accidental iOS Safari zoom; `PageHeader` used desktop-sized spacing/titles on narrow phones.
3. **Excessively Long Mobile Dashboard (`dashboard/page.tsx`, `dish-sales-tracker.tsx`):** Rendered the full desktop `DishSalesTracker` (search bar, category filter pills, sort buttons, full list) above Recent Orders and Live Service Queue on phones, and squeezed Recent Orders (`Table · #ORD`, 2 badges, and amount) onto one cramped flex line that wrapped awkwardly at `360px`.
4. **Mobile Live Service & Kitchen Display Friction (`tables-workspace.tsx`, `kitchen-workspace.tsx`):**
   - `TablesWorkspace` rendered a multi-row filter chip wall pushing tables down the viewport on phones.
   - `KitchenWorkspace` stacked all 3 desktop Kanban columns vertically on phones instead of offering a focused stage switcher.
5. **Desktop Dialog Sizing on Mobile (`dashboard/menu/page.tsx`):** The Add/Edit Menu Item dialog did not expand to a true full-height edge-to-edge mobile editor with safe-area sticky header/footer.
6. **Bloated Public Guest QR Menu Header (`public-menu-view.tsx`):**
   - Repeated the Table label **three separate times** (cover pill, identity card badge, and `"Dine-In Menu Table X"` tag).
   - Displayed a decorative `"Live Digital Menu"` sparkle badge.
   - Rendered a tall `144px` artificial gradient banner even when no restaurant cover image was uploaded, pushing actual food down the screen.
7. **Incomplete PWA Configuration (`manifest.ts`, no safe service worker or offline/install UX):** `manifest.ts` lacked `id`, `scope`, `categories`, and `192x192` icon sizing; there was no safe static-only service worker, offline/reconnect banner, or platform-aware PWA install guidance.

---

## 3. Implemented Improvements

### A. Mobile Design System & Native-Style App Shell
- **`src/app/globals.css`:** Added `touch-action: manipulation`, `-webkit-tap-highlight-color: transparent`, `overscroll-behavior-y: none`, `@media (max-width: 767px)` `16px` input font-size rule to prevent iOS Safari zoom without disabling pinch-zoom, and `@media (display-mode: standalone)` polish.
- **`src/components/ui/page-header.tsx`:** Compacted mobile title scale (`24px` → `30px` desktop), spacing, and description sizing (`13px` → `14px`).
- **`src/components/layout/dashboard-shell.tsx`:**
  - Refined compact mobile top app bar with restaurant logo/identity, current screen context, notifications, and `44px` Live Menu touch target.
  - Preserved 5 bottom tabs (`Home`, `Orders`, `Menu`, `Tables`, `More`) with `48px` touch targets, `env(safe-area-inset-bottom)` padding, live orders badge, and active highlighting on `More` for all secondary routes.
  - Replaced the 2-column tile grid in `"More"` with a grouped native list (**Menu & Service**, **Insights**, **Management**, **Support**), `48px` tap rows, keyboard focus management, optional PWA install row, and restrained secondary `Sign Out` row.

### B. Mobile Dashboard (`src/app/dashboard/page.tsx`, `src/components/dashboard/dish-sales-tracker.tsx`)
- Reordered mobile overview so **Live Service Queue** appears first for operational staff (`order-1 lg:order-2`), followed by **Top Dishes** compact mobile summary (`compactMobile` prop showing top 5 dishes + `"Analytics"` link without horizontal clipping, preserving full report on `md+` and `/dashboard/analytics`) and **Recent Orders**.
- Rebuilt Recent Orders rows as clean 2-line native mobile transaction rows (`Table / Channel #ORD` + right-aligned amount on line 1; time + status/payment badges on line 2), capped to 6 items with `"View all"`.

### C. Mobile Live Service & Kitchen Display (`tables-workspace.tsx`, `kitchen-workspace.tsx`)
- Replaced the multi-row mobile filter chip wall in `TablesWorkspace` with a single-row horizontally scrollable pill bar (`sm:flex-wrap` on desktop) so physical tables stay above the fold.
- Added a phone-only (`lg:hidden`) 3-stage segmented tab switcher (`New`, `Queue`, `Preparing`) in `KitchenWorkspace` with `44px` touch targets and live counts, while keeping the full 3-column Kanban board on tablets and monitors (`lg+`).

### D. Mobile Menu Editor (`src/app/dashboard/menu/page.tsx`)
- Upgraded the Add/Edit Menu Item dialog to render as a full-height edge-to-edge mobile editor (`h-[100dvh] w-screen rounded-none sm:h-auto sm:max-w-2xl sm:rounded-xl`) with safe-area padding on both the sticky header and sticky bottom `Cancel / Save` bar.

### E. Public Guest QR Menu Header Redesign (`src/components/menu/public-menu-view.tsx`)
- Removed the 144px artificial gradient fallback when no cover photo is uploaded; cover banner renders only when an actual `coverImageUrl` exists (and is omitted on `MINIMAL` for instant text-first food discovery).
- Eliminated triple-repeated table labels — **Table context is now shown once** cleanly alongside optional authoritative `Pure Veg` indicator.
- Removed the decorative `"Live Digital Menu"` sparkle badge.
- Preserved distinct visual identities across `MODERN`, `CLASSIC` (`font-serif` + warm ivory `#FAF7F2` + circular logo), and `MINIMAL` (ultra-compact text-first).

### F. Mobile Marketing Header & PWA Readiness (`manifest.ts`, `public/sw.js`, `pwa-manager.tsx`, `site-header.tsx`)
- Enhanced `src/app/manifest.ts` with `id`, `scope: "/"`, `categories`, and `192x192` + `512x512` (`any` & `maskable`) icons.
- Created `public/sw.js`: strictly caches only immutable static assets (`/_next/static/*`, `/assets/*`) and **explicitly bypasses** `/api/*`, `/dashboard`, `/admin`, `/menu/`, `/login`, and `/register` so sensitive tenant data, auth, payments, and live orders are never cached unsafely; does not force-reload active service sessions.
- Created `src/components/pwa/pwa-manager.tsx`: registers `/sw.js`, renders a clean offline/reconnected status bar (`PwaRuntimeBridge`), and provides platform-appropriate install guidance (`PwaInstallMenuRow` — native `beforeinstallprompt` on Android/Chrome and `"Share → Add to Home Screen"` guidance on iOS Safari) inside the mobile `More` sheet.
- Added `pt-[env(safe-area-inset-top)]` to `SiteHeader` for notched mobile browsers.

---

## 4. Modified & Created Files (This Phase)

**Created:**
- `public/sw.js` — Safe static-only PWA service worker.
- `src/components/pwa/pwa-manager.tsx` — Service worker registration, offline/reconnect banner, and platform-aware PWA install row.
- `MOBILE_PWA_FINAL_REVIEW.md` — This review report.

**Modified:**
- `src/app/globals.css` — Mobile touch responsiveness, iOS input zoom prevention, standalone PWA polish.
- `src/components/ui/page-header.tsx` — Compact mobile typography and spacing.
- `src/components/layout/dashboard-shell.tsx` — Native top bar, active-state bottom nav, grouped `"More"` sheet, offline banner, and PWA install row.
- `src/app/dashboard/page.tsx` — Mobile operational priority ordering and 2-line native Recent Orders rows.
- `src/components/dashboard/dish-sales-tracker.tsx` — Compact mobile top-5 dish summary (`compactMobile`) with Analytics link.
- `src/components/live-service/tables-workspace.tsx` — Single-row scrollable mobile status filter strip.
- `src/components/live-service/kitchen-workspace.tsx` — Phone single-stage segmented KDS switcher (`lg:hidden`) + tablet/desktop 3-column board.
- `src/app/dashboard/menu/page.tsx` — Full-height mobile Add/Edit Menu Item editor with safe-area sticky footer.
- `src/components/menu/public-menu-view.tsx` — Food-first guest header redesign (no triple table labels, no decorative badges, no artificial gradient bloat).
- `src/app/manifest.ts` — Complete PWA manifest (`id`, `scope`, `categories`, `192x192` + `512x512` icons).
- `src/components/layout/site-header.tsx` — Safe-area top inset support for mobile marketing header.

---

## 5. Verification, Testing & Remaining Blockers

| Check | Result | Notes |
| --- | --- | --- |
| `pnpm exec tsc --noEmit` | **PASSED (exit 0)** | Zero TypeScript errors across the repository. |
| `pnpm lint` | **PASSED (exit 0)** | Zero ESLint warnings/errors in any file modified in this phase (cleaned unused `Sparkles` import in `public-menu-view.tsx`). |
| Desktop Regression Preservation | **Verified via code inspection** | All mobile adaptations use responsive prefixes (`lg:hidden`, `sm:...`, `md:...`, `lg:...`) leaving desktop layouts (`1280px` / `1440px`), pricing, auth, SEO, GA4, Clarity, and existing QR URLs untouched. |
| Real-Device & Multi-Viewport Browser Screenshots (`320px`–`1440px`, Android/iOS PWA) | **Not executed in this session** | Unsandboxed local browser/Playwright execution was previously declined by user permission, and physical Android/iOS devices are not attached to this environment. |

### Remaining Blockers for Final Sign-Off
1. **Live Multi-Viewport Visual Inspection (`320px`, `360px`, `375px`, `390px`, `414px`, `430px`, `768px`, `1024px`, `1280px`, `1440px`):** Please inspect the running app across mobile and desktop viewports (or approve running an automated Playwright screenshot pass) to visually sign off on the redesigned mobile shell, `"More"` sheet, Dashboard, Live Service, KDS, Menu Editor, and Guest QR Menu.
2. **Real-Device PWA Install Test (Android Chrome & iOS Safari):** Verify standalone Home Screen launch, safe-area insets, and offline/reconnect banner on an actual Android and iOS device over HTTPS in staging/production.
3. **Fresh Production Build:** Run `pnpm build` before deploying to confirm production bundle sizes and SW asset delivery.
