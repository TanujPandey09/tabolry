# Tablory — Stage E: Public Guest QR Menu (`/menu/[slug]` & `/menu/[slug]/t/[token]`)

**Status:** Code & Static Verification Complete (All 3 templates `MODERN`, `CLASSIC`, `MINIMAL`, ordering flow, UPI checkout, table sessions, and multilingual switching preserved)

---

## Stage E Upgrades Applied (`src/components/menu/public-menu-view.tsx`)

1. **Long Restaurant Name Wrapping:** Changed restaurant `<h1>` from single-line `truncate` to `line-clamp-2 break-words` so long Indian restaurant names remain readable on `320px–430px` phones.
2. **Removed Minimal Template Negative Bleed:** Removed `-mx-2` on Minimal template dish items (`px-2.5 rounded-xl`), eliminating horizontal bleed inside bounded containers and `/dashboard/appearance` live preview.
3. **320px-Safe Sticky Filter & Category Bars:** Enforced `min-w-0 max-w-full` containment on both the dietary filter strip and category pill bar, and increased mobile pill heights to `min-h-[38px]` for reliable thumb tapping.
4. **Touch Target Upgrades:** Upgraded Share & Restaurant Details utility buttons to `>= 44x44` on mobile (`min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)]`), upgraded dish shortlist bookmark button from `28x28` to `36x36`, and added `min-w-0 max-w-full` on dish rows.
5. **Safe-Area Verification:** Confirmed floating bottom cart bar, dish customization sheet, photo viewer, and checkout/running-bill drawer respect `env(safe-area-inset-bottom)` and `max-h-[92dvh]`.

---

## Verification

- **`pnpm exec tsc --noEmit`:** **PASS (exit 0)**
- **`pnpm lint`:** **PASS (exit 0)** — zero new warnings/errors.
