# Tablory — Stage D: Public Marketing Landing Page (`/`)

**Status:** Code & Static Verification Complete (Playwright QA skipped per user instruction; desktop editorial design, photography, SEO, GA4/Clarity analytics, and cookie consent preserved)

---

## Stage D Root-Cause Fixes Implemented

1. **Restored Editorial Typography Hierarchy (`src/components/landing/home-editorial.tsx`):**
   - Replaced manually shrunk mobile hero `<h1>` (`text-[2.1rem]`) with Stage A's fluid token `--text-marketing-hero` (`clamp(2.25rem, 6.5vw + 0.85rem, 4.5rem)`, `36px–72px`).
   - Unified mobile and desktop hero value proposition copy and trust chips (`14-day free trial`, `No guest app`, `0% order commission`).
   - Upgraded `UseCaseSection` `<h2>` from `text-[1.85rem]` to `--text-marketing-h2` (`clamp(1.875rem, 3.8vw + 0.85rem, 3.25rem)`, `30px–52px`).
2. **Fixed Pricing Visibility, Hierarchy & Removed Unsupported Badge (`src/components/landing/home-commercial.tsx`):**
   - Removed the unsupported `"Most Popular"` badge from the Standard plan card.
   - Upgraded `PricingSection` `<h2>` to `--text-marketing-h2` and plan prices to `--text-marketing-price` (`clamp(2.375rem, 3vw + 1.25rem, 3.25rem)`).
   - Replaced `MobilePricingSwitcher` (which hid Pay Per Use behind a tab click on mobile) with a direct responsive grid (`grid-cols-1 sm:grid-cols-2`) so both **Standard** and **Pay Per Use** plans are immediately discoverable on mobile.
   - Removed the collapsed mobile `<details>` accordion around `PricingCalculator` so visitors on every viewport can directly compare monthly vs pay-per-use pre-tax and GST totals.
3. **Resolved `ImportLiveDemo` 320px Overflow & Duplicate Replay Control (`src/components/landing/import-live-demo.tsx`):**
   - Restricted the card-internal `Replay` button to `hidden lg:inline-flex` so mobile no longer renders two `Replay` buttons simultaneously when viewing `Extracted Items`.
   - Added `min-w-0 max-w-full overflow-hidden` across the grid tracks and extracted-items card to eliminate the `322px` right-edge overflow at `320px` detected in Stage B baseline inspection, and upgraded mobile switcher tabs to `>= 44px`.

---

## Verification

- **`pnpm exec tsc --noEmit`:** **PASS (exit 0)**
- **`pnpm lint`:** **PASS (exit 0)** — zero warnings/errors in modified landing files.

Ready to proceed to **Stage E (Public Guest QR Menu `/menu/[slug]`)** whenever you're ready.
