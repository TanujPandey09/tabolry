# Tablory — Stage B: Production-Grade Responsive Application Shell & Shared Components

**Status:** Implemented & Visually Verified (Ready for Stage B Approval Gate — Stage C/D/E not yet started)

---

## 1. Browser Verification & Unresolved Stage A Findings Resolved

Before applying Stage B modifications, isolated Playwright Chromium verification was executed directly against a dedicated production/dev server on `127.0.0.1:3198` (without requiring access to any personal browser profile).

### Unresolved Stage A Landing Findings (Documented for Stage D — Landing Sections Untouched in Stage B)
- **Hero & Use-Case Photography Visibility:** Verified live on `/` at `320x800` and `390x844` — `hero-indian-table.jpg` renders above/at fold (`286x257` at `320px`, `356x320` at `390px`, `opacity: 1`) and `usecase-*.jpg` images render cleanly (`288x180` at `320px`, `opacity: 1`) once scrolled into `whileInView`. `0x0` dimensions reported in naive DOM snapshots belong intentionally to desktop-only hidden phone variants (`hidden md:block`) or inactive preview tabs (`printed-indian-menu.jpg` behind `"extracted"` default tab).
- **Compressed Marketing Typography Hierarchy:** Computed `<h1>` on `/` measured `33.6px` at `320px` and Use-Case `<h2>` headings measured `29.6px`, visually compressed relative to section density. Deferred to Stage D landing refinements using centralized Stage A marketing tokens (`--text-marketing-hero`, `--text-marketing-h2`).
- **Hidden Overflow Masked by Global `overflow-x: clip`:** On `/` at `320px`, DOM bounding-box inspection detected a real element-level overflow inside `ImportLiveDemo` (`right: 322px` > `320px` viewport), masked from window scrollbars by global `html, body { overflow-x: clip; }` in `src/app/globals.css`. Stage B removed global `overflow-x: clip` from `html, body` so layout regressions surface during verification while Stage D fixes `ImportLiveDemo`.

---

## 2. Stage B Architectural & Component Changes

### Global Foundation (`src/app/globals.css`)
- Added centralized application tokens: `--text-app-card`, `--container-app-narrow` (`48rem`), `--container-app-wide` (`90rem`), alongside Stage A typography, container, radius, safe-area (`--safe-top`, `--safe-bottom`), shell height (`--dashboard-mobile-header-height`, `--dashboard-mobile-nav-height`), and z-index layer tokens (`--z-sticky`, `--z-header`, `--z-nav`, `--z-sheet`, `--z-modal`, `--z-toast`).
- Removed global `html, body { overflow-x: clip; }` workaround and enforced `min-width: 0`.

### Responsive Application Shell (`src/components/layout/dashboard-shell.tsx` & `src/components/notifications/notification-center.tsx`)
- **320–359px Compact Mobile:** Applied `px-3 min-[360px]:px-4` main container gutters, bottom-nav compact `px-0.5 min-[360px]:px-1`, `min-w-0` restaurant title truncation in mobile top bar, and pixel-capped active pill widths (`max-w-[40px] min-[360px]:max-w-[48px]`) to survive 200% browser text zoom without overflow.
- **Tablet Adaptive Layout (`640–1023px`):** Preserves full-width main workspace (`px-6`) with single mobile top bar + bottom navigation until `1024px` (`lg:`), avoiding cramped `256px` sidebar + narrow workspace collisions at `768px`.
- **Desktop Workspace-Aware Max-Widths (`1024–2560px`):** Replaced single universal `max-w-6xl` with `contentWidth` (`narrow` | `default` | `wide` | `full`) defaulting to `wide` (`--container-app-wide`: `1440px`) on `/dashboard/orders`, `/dashboard/tables`, and `/dashboard/analytics`, and `default` (`--container-app`: `1152px`) elsewhere.
- **Touch Targets & Safe-Area Layering:** Mobile top bar brand tile link, `NotificationCenter` bell trigger, and External Link action enforce `>= 44x44` hit areas on `< lg`; headers use `z-[var(--z-header)]`, bottom nav uses `z-[var(--z-nav)]` + `--safe-bottom`, and `More` sheet uses `z-[var(--z-sheet)]` + `Escape` close + safe bottom scroll inset so `Sign Out` remains reachable at `320x568`.

### Shared UI Primitives (`src/components/ui/*`)
- **`page-header.tsx`:** Consumes `--text-app-title`, enforces `min-w-0` + `break-words`, wraps action clusters cleanly at `320px` without clipping.
- **`button.tsx`:** Enforces `min-h-[var(--touch-target-min)]` (`44px`) across `default`, `sm`, `lg`, and `icon` variants on `< sm` while preserving desktop compact sizing (`sm+`).
- **`input.tsx`, `textarea.tsx`, `select.tsx`:** Enforce `min-h-[var(--touch-target-min)]` on `< sm`, `text-base sm:text-sm` (`16px` mobile font-size preventing iOS auto-zoom), `min-w-0 max-w-full`, option label truncation inside `SelectTrigger`, and viewport-clamped `SelectContent` (`max-w-[calc(100vw-2rem)]`).
- **`card.tsx`:** Adopts `--radius-card`, `--text-app-card`, `min-w-0 max-w-full`, and responsive padding (`p-4 sm:p-6`).
- **`dialog.tsx` & `mobile-filter-sheet.tsx`:** Use `--z-modal` / `--z-sheet`, `--safe-bottom`, `--text-app-section`, `44px` close hit targets on mobile, and header clearance (`pr-12 sm:pr-8`).
- **`table.tsx`:** Ensures `min-w-0 max-w-full overflow-x-auto`.
- **New Stage B Primitives for Stage C–F Adoption:**
  - `src/components/ui/sticky-action-bar.tsx` (`StickyActionBar` respecting `--dashboard-mobile-nav-height` and `--safe-bottom`)
  - `src/components/ui/segmented-control.tsx` (`SegmentedControl` with `44px` mobile hit targets and `tab` ARIA semantics)
  - `src/components/ui/responsive-data-list.tsx` (`ResponsiveDataList` rendering mobile card stacks below breakpoint and semantic desktop `<Table>` above)

---

## 3. Verification Results (Post-Final-Edit)

- **TypeScript (`pnpm exec tsc --noEmit`):** Exit code `0`
- **ESLint (`pnpm lint`):** Exit code `0` (0 warnings/errors in Stage B modified/created files)
- **Isolated Production Build (`$env:NEXT_DIST_DIR=".next-qa"; pnpm exec next build`):** Exit code `0` (`65/65` static pages compiled cleanly; temporary `.next-qa` cleaned up afterward and `tsconfig.json` restored)
- **Playwright 17-Viewport & Stress Audit (`stageb-verify.mjs` against isolated `next start` + disposable QA tenant, cleaned up after run):**
  - **Viewports Tested:** `320`, `360`, `375`, `390`, `414`, `430`, `480`, `540`, `640`, `768`, `820`, `1024`, `1280`, `1440`, `1536`, `1920`, `2560` across `/dashboard`, `/dashboard/orders`, `/dashboard/profile` + `/login` (`320, 360, 768, 1440`)
  - **Horizontal Overflow (`scrollWidth > innerWidth` or child `right > innerWidth + 1.5`):** `0` across all 17 viewports on all tested routes
  - **Touch Target Verification (`/dashboard/profile` `320–540px`):** `0` buttons/links under `44px` (`smallButtons = 0`)
  - **More Sheet (`320x568`):** Opens at full `320px` width, `Sign Out` action accessible, dismisses cleanly via `Escape`
  - **Landscape Phone (`568x320` on `/dashboard`):** `docOverflow = false`, `overflows = 0`
  - **200% Root Font Scaling (`32px` html font-size at `390x844` on `/dashboard/profile`):** `h1 = 44px`, `docOverflow = false`, `overflows = 0`
  - **Workspace Max-Width Scaling at `1920px–2560px`:** `/dashboard/orders` `mainContainerWidth = 1440px` (`wide`) vs `/dashboard` & `/dashboard/profile` `1152px` (`default`)
  - **Mobile Input Font Size (`/login` `320–360px`):** `16px`
  - **Desktop vs Mobile Navigation Transition:** `< 1024px` renders mobile header + bottom nav (`navVisible = true, asideVisible = false`); `>= 1024px` renders fixed sidebar + desktop header (`navVisible = false, asideVisible = true`)
  - **Visual Screenshots Inspected (`scratch/stage-b-after/`):** `dashboard-{320,390,768,1440,1920}.png`, `dashboard-320-more-sheet.png`, `orders-{320,1440}.png`, `profile-320.png`, `login-320.png`

---

## 4. Known Deferred Defects (Out of Stage B Scope)

1. **Stage C (`dashboard/*` page modules):** Overview date-range chips (`Today/Yesterday/Last 7d/Last 30d`: `h=28px`), Live Switch (`h=24px`), and `/dashboard/orders` custom tab pills (`h=38px`) & `Grid/List` toggle (`h=32px`) use page-local controls that should migrate to `SegmentedControl` / `StickyActionBar` / `ResponsiveDataList` in Stage C. Tables, Menu, Categories, Appearance, Analytics, and Settings pages remain in Stage C scope.
2. **Stage D (Public Marketing `/` & `/login`):** `ImportLiveDemo` `322px` horizontal overflow on `320px`, compressed H1/H2 marketing typography (`33.6px` / `29.6px`), and minor sub-44px utility icons on `/login`.
3. **Stage E (Public Guest Menu `/menu/[slug]`):** Guest menu mobile sticky cart/navigation polish.
