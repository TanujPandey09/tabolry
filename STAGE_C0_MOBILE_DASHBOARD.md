# Tablory — Stage C.0: Premium Mobile Dashboard & Native PWA Experience

**Status:** Implemented & Visually Verified — **Stopped at Stage C.0 Approval Gate** (Desktop `1024px+` preserved; ready for Stage C.1 Live Orders & Kitchen Display upon approval)

---

## 1. Previous Design Problems (Before Stage C.0)

Inspected directly in Stage B baseline screenshots (`scratch/stage-b-after/dashboard-{320,390,768,1440}.png`):
1. **Compressed Desktop Hierarchy on Mobile:** The mobile dashboard rendered the full desktop `PageHeader` with verbose subtitle copy, a 4-button horizontal period strip (`Today / Yesterday / Last 7d / Last 30d` at `28px` height), and a separate `Live` switch row, consuming almost half the initial fold before showing any metrics.
2. **Disconnected Financial & Operational Cards:** `Collected sales`, `Orders`, `Occupied`, and `Payment due` sat in 3–4 separate white cards with weak visual hierarchy — failing to anchor the owner's financial summary or separate historical period sales from live outstanding bills.
3. **Oversized Quick Action Stack:** Five stacked full-width link rows below the queue created long vertical scrolling on phones.
4. **Duplicate / Unsynced Top Dishes State:** `DishSalesTracker` held an independent internal `period` state that did not update when the dashboard reporting period changed.
5. **Tablet Stretched Layout (`640–1023px`):** Tablet viewports stretched phone-stacked cards across `720–772px` without pairing financial and live operational blocks intentionally.

---

## 2. New Mobile & Tablet Information Architecture (`< 1024px`)

Implemented in `src/components/dashboard/mobile-dashboard-view.tsx` and mounted alongside the preserved desktop layout in `src/app/dashboard/page.tsx` using a single shared state & data pipeline:

1. **Application Header (Stage B `DashboardShell`):** Brand avatar/logo, gracefully truncated restaurant name, workspace subtitle, `>= 44x44` notification trigger, and live guest menu shortcut.
2. **Compact Native Overview Heading & Controls:**
   - Row 1: `Overview` (`24–28px`) + tappable publication status pill (`Menu live` / `Draft menu`, `min-h-[44px]`, invokes existing `togglePublish`).
   - Row 2: Dynamic timezone-aware date (`Sunday, 6 December` via `analytics.timezone`) + `Refresh` button (`44x44`) + `Today ▾` trigger (`min-h-[44px]`) opening an accessible **Reporting Period** bottom sheet (`Today`, `Yesterday`, `Last 7 Days`, `Last 30 Days`) with explicit separation between historical totals and live floor counters.
3. **Financial Overview — Obsidian Primary Visual Anchor (`#18181B`):**
   - **Ordering mode:** `Collected sales · {period}` hero amount (`30–36px`, `tabular-nums`, `break-words` for large INR values), confirmed paid order count, hairline divider, and balanced 2-column split for `Digital orders · {period}` and `Payment due · Live` (`amber-400` highlight when `> 0`, with unpaid open count). Zero fabricated percentages or charts.
   - **View-Only mode:** Adapts cleanly to `QR scans · {period}`, all-time scans, `Menu items`, and `Table QR codes` without showing irrelevant ordering or payment metrics.
4. **Live Operational Metrics (`ORDERING` mode):**
   - Two balanced surface tiles (`Occupied tables` showing `occupied / total` live floor sessions, and `In kitchen` showing real `CONFIRMED + PREPARING` count with `PENDING` waiting sub-label). Pairs side-by-side with the Obsidian Financial Overview on `640–1023px` tablets (`sm:grid-cols-12`).
5. **Contextual Attention & Setup Strip:** Compact native callouts for pending orders, unsettled bills, draft menu, or expiring trial (only when relevant), plus first-time setup checklist when `needsSetup` is true.
6. **Live Service Queue (`ORDERING` mode):** Single clean surface with total active count pill (`tabular-nums`, fixed min-width preventing layout shifts), 4 tappable rows (`New orders`, `Confirmed`, `Preparing`, `Served`) backed by existing `liveQueue`, calm zero-order message when `0`, and primary `Open live service →` CTA (`min-h-[44px]`).
7. **Compact Quick Actions Bar:** 4 balanced icon-and-label tiles (`Add dish`, `Table QR`, `Live menu`, `Shortcuts`). Tapping `Shortcuts` opens an accessible bottom sheet preserving direct access to `Import menu from Photo/PDF`, `Customize menu appearance`, `View full analytics`, `Manage menu categories`, `Restaurant profile & UPI`, and `Billing & subscription`.
8. **Top-Performing Dishes (`ORDERING` mode):** Synced to the dashboard's active reporting period (zero duplicate period filters), displays up to 5 dishes with wrapped dish names (`line-clamp-2 break-words`), units sold, formatted revenue (`tabular-nums`), restrained 4px proportional bar, `View analytics →` link, and clean empty state.
9. **Recent Orders (`ORDERING` mode):** Native divided list (zero desktop table, zero nested cards), up to 5 orders showing `{Channel/Table} · #{orderNumber}`, right-aligned `tabular-nums` currency, timezone-formatted time, clearly separated order status and payment status, and `View all orders →` link.

---

## 3. Component Changes & Modified Files

- **Created:** `src/components/dashboard/mobile-dashboard-view.tsx` — Native mobile/tablet PWA dashboard experience + accessible bottom sheets (`Reporting period`, `More shortcuts`).
- **Modified:** `src/app/dashboard/page.tsx` — Integrated `MobileDashboardView` (`lg:hidden`), preserved the approved desktop dashboard (`hidden lg:block`), and added real PWA `visibilitychange` (app resume) + `online`/`offline` freshness hooks sharing the single `loadData()` pipeline.
- **Modified:** `src/components/dashboard/dish-sales-tracker.tsx` — Synced `period` state with `defaultPeriod` prop changes.

---

## 4. Before-and-After Visual Evidence

- **Before Stage C.0 (`scratch/stage-b-after/`):**
  - `dashboard-320.png`, `dashboard-390.png`, `dashboard-768.png`, `dashboard-1440.png`
- **After Stage C.0 (`scratch/stage-c0-after/`):**
  - `rich-320-fold.png`, `rich-360-fold.png`, `rich-390-fold.png`, `rich-390-full.png`
  - `rich-640-fold.png`, `rich-768-fold.png`, `rich-1024-fold.png`, `rich-1440-fold.png`, `rich-1920-fold.png`
  - `rich-390-period-sheet.png`, `rich-390-shortcuts-sheet.png`
  - `empty-draft-390-full.png` (zero-order draft restaurant)
  - `view-only-390-full.png` (view-only restaurant mode)

---

## 5. Responsive Verification Matrix (Playwright Production Build)

Tested via `stagec0-verify.mjs` against isolated `next start` (`.next-qa`) using controlled disposable QA tenants (cleaned up in `finally`):

| Viewport | `docOverflow` | Child `overflows` | `h1` Computed | Hero Financial Amount | Touch Targets `< 44px` (`< lg`) | Nav / Sidebar | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `320x844` | `false` (`320/320`) | `0` | `24px` | `30px` | `0` | Bottom Nav | **PASS** |
| `360x844` | `false` (`360/360`) | `0` | `24px` | `30px` | `0` | Bottom Nav | **PASS** |
| `375x844` | `false` (`375/375`) | `0` | `24px` | `30px` | `0` | Bottom Nav | **PASS** |
| `390x844` | `false` (`390/390`) | `0` | `24px` | `30px` | `0` | Bottom Nav | **PASS** |
| `414x844` | `false` (`414/414`) | `0` | `24px` | `30px` | `0` | Bottom Nav | **PASS** |
| `430x844` | `false` (`430/430`) | `0` | `24px` | `30.96px` | `0` | Bottom Nav | **PASS** |
| `640x1024` | `false` (`640/640`) | `0` | `28px` | `36px` | `0` | Bottom Nav | **PASS** |
| `768x1024` | `false` (`768/768`) | `0` | `28px` | `36px` | `0` | Bottom Nav | **PASS** |
| `820x1024` | `false` (`820/820`) | `0` | `28px` | `36px` | `0` | Bottom Nav | **PASS** |
| `1024x900` | `false` (`1024/1024`) | `0` | `28.29px` | Desktop KPI | N/A | Desktop Sidebar | **PASS** |
| `1440x900` | `false` (`1440/1440`) | `0` | `30px` | Desktop KPI | N/A | Desktop Sidebar | **PASS** |
| `1920x900` | `false` (`1920/1920`) | `0` | `30px` | Desktop KPI | N/A | Desktop Sidebar | **PASS** |
| `2560x900` | `false` (`2560/2560`) | `0` | `30px` | Desktop KPI | N/A | Desktop Sidebar | **PASS** |
| Landscape `568x320` | `false` | `0` | `28px` | `36px` | `0` | Bottom Nav | **PASS** |
| Landscape `844x390` | `false` | `0` | `28px` | `36px` | `0` | Bottom Nav | **PASS** |
| Empty / Draft (`390x844`) | `false` | `0` | `24px` | `30px` (`₹0`) | `0` | Bottom Nav | **PASS** |
| View-Only (`390x844`) | `false` | `0` | `24px` | `30px` (Scans) | `0` | Bottom Nav | **PASS** |

- **Post-Screenshot Micro-Fixes Applied:**
  1. Replaced `"Occupied tables"` label on `< 360px` with `"Occupied"` (`min-[360px]:inline` shows `"Occupied tables"`) to eliminate `"Occupied tabl..."` truncation at `320px`.
  2. Added `flex-wrap` on Recent Orders metadata row (`line 2`) to resolve the `5px` `200%` text-zoom overflow spotted at `390px`.

---

## 6. Accessibility, PWA & Data-Integrity Verification

- **Accessibility:** All `< 1024px` interactive controls (`Menu live` toggle, `Refresh`, `Period` selector, `Live service queue` rows, `Quick actions` tiles, `View analytics`, `View all orders`, bottom sheet rows & close buttons) verified at `>= 44px` (`smallBtns = 0`). Bottom sheets use `role="dialog"`, `aria-modal="true"`, backdrop click dismissal, body scroll lock, and `Escape` key closing.
- **PWA Readiness:** Reuses Stage B `DashboardShell` safe-area insets (`--safe-top`, `--safe-bottom`, `--dashboard-mobile-nav-height`), `82dvh` bottom sheets, real `navigator.onLine` / `online` / `offline` notice (no fake connection indicator), and automatic `visibilitychange` resume refresh. Service worker caching policy unchanged.
- **Data Integrity:** Zero backend API changes; uses authoritative `/api/restaurants/current?include=stats`, `/api/analytics?period=...`, and `/api/analytics/dish-sales?period=...`. Historical sales remain strictly separated from live `Payment due`, `Occupied tables`, and `Live service queue`.
- **Build & Static Checks:**
  - `pnpm exec tsc --noEmit`: **PASS (exit 0)**
  - `pnpm lint`: **PASS (exit 0)**
  - `next build` (isolated `.next-qa`, cleaned up afterward): **PASS (exit 0, `65/65` routes)**

---

**STOPPING AT STAGE C.0 APPROVAL GATE.**  
Once you visually approve Stage C.0, I am ready to proceed immediately to **Stage C.1 — Live Orders & Kitchen Display**.
