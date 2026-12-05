# Tablory — Stage C.1: Live Orders & Kitchen Display (`/dashboard/orders`)

**Status:** Code & Static Verification Complete (Playwright Browser QA & Unsandboxed Production Build Skipped per User Instruction)

---

## 1. Scope & Changes Implemented

Stage C.1 focused exclusively on `/dashboard/orders` and its 4 operational workspaces, preserving 100% of existing desktop layouts, FIFO ticket sorting, real-time sync, audio chimes, thermal/WhatsApp printing, and order/session API contracts:

1. **Live Orders Header & Tab Switcher (`src/app/dashboard/orders/page.tsx`):**
   - Mobile `<h1>` uses centralized `--text-app-title` fluid typography (`min-w-0 flex-wrap`).
   - Mobile `Chime` and `Sync` header icon buttons enforce `>= 44x44` hit targets (`min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)]`).
   - Mobile 4-tab view switcher (`Tables | Orders | Kitchen | History`) upgraded from `38px` to `>= 44px` (`min-h-[var(--touch-target-min)]`).
2. **Tables Workspace (`src/components/live-service/tables-workspace.tsx`):**
   - `Needs attention` quick-jump table buttons upgraded to `min-h-[var(--touch-target-min)] sm:min-h-8`.
   - `Grid / List` toggle buttons upgraded from `32px` to `min-h-[var(--touch-target-min)] sm:min-h-8`.
   - Mobile quick filter strip (`All`, `Attention`, `Unpaid`, `More`) upgraded from `38px` to `44px` with compact `320px` padding (`px-1.5 min-[360px]:px-2.5 text-[11px] min-[360px]:text-xs truncate`) so all 4 controls fit without overflow on `320px`.
   - Added `min-w-0` on the master-detail grid and table list container.
3. **Orders Workspace (`src/components/live-service/orders-workspace.tsx`):**
   - Removed mobile `h-10` override on search input so it inherits `44px` touch height from Stage B `Input`.
   - Upgraded mobile filter bottom sheet channel/status buttons from `42px` to `min-h-[var(--touch-target-min)]` (`44px`).
   - Added `max-w-full break-words` on table/channel badges to protect `320px` cards with long table labels.
4. **Kitchen Display (`src/components/live-service/kitchen-workspace.tsx`):**
   - Channel filter pills (`All`, `Dine-In`, `Takeaway`, `Delivery`) upgraded to `min-h-[var(--touch-target-min)] sm:min-h-[32px]` inside a horizontal-scroll-safe container (`overflow-x-auto scrollbar-none`).
   - `Chime`, `Sync`, and `Full-Screen KDS` buttons upgraded to `min-h-[var(--touch-target-min)] sm:min-h-0 sm:h-9`.
   - Added `min-w-0` on the Kanban grid and column sections.
5. **History Workspace (`src/components/live-service/history-workspace.tsx`):**
   - Replaced the tall 3-row mobile summary stack with a compact `2+1` summary grid (`grid-cols-2 sm:grid-cols-3`), highlighting `Confirmed collections` in an Obsidian `#18181B` primary card on mobile (`col-span-2`) while preserving the 3-column desktop card strip (`sm+`).

---

## 2. Verification Results

- **`pnpm exec tsc --noEmit`:** **PASS (exit 0)**
- **`pnpm lint`:** **PASS (exit 0)** — zero warnings/errors in Stage C.1 modified files.
- **Playwright Browser Verification & Production Build:** **SKIPPED** per explicit user instruction (`"SKIO PLAYERIGHT QA"`). Live multi-viewport screenshots were not captured for Stage C.1.

---

**STOPPING AT STAGE C.1 APPROVAL GATE.**  
Confirm when you would like to proceed to the next stage (**Stage C.2 — Menu Management, Categories, Tables & QR, Appearance, Analytics** or **Stage D — Marketing Landing Page**).
