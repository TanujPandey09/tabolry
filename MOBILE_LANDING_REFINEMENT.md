# Tablory — Mobile-First Landing Page Experience Refinement

## 1. Identified Mobile Problems

1. **How It Works (`workflow-motion.tsx`):** Stacked Guest Menu, Kitchen Display, and Counter Bill vertically on phones (~1,200px+ of stacked panels), making the 5-stage connected workflow hard to follow and leaving an oversized empty Kitchen panel during Step 1.
2. **Hero Section (`home-editorial.tsx`):** Long 3-sentence desktop paragraph and tall image aspect (`4/4.2`) pushed the running-bill visual further down on `360px–390px` screens, with redundant trust text (`14-day free trial` repeated right below the `Start 14-day free trial` CTA).
3. **Menu Import Demonstration (`import-live-demo.tsx`):** Stacked a `400px` printed menu photo directly above a `400px` extracted-items card on mobile (`~850px` total vertical height).
4. **Pricing Section (`home-commercial.tsx`) & Calculator (`pricing-calculator.tsx`):** Rendered a 4-row introductory `<dl>` table above the actual plan cards on mobile (forcing users to scroll before seeing Standard ₹499/mo and Pay Per Use ₹29/table), and displayed non-editable slider value badges.
5. **Use Cases & Footer (`home-editorial.tsx`, `site-footer.tsx`):** Desktop vertical padding and `aspect-video` sizing created extra scrolling on mobile; footer lacked bottom safe-area inset padding (`env(safe-area-inset-bottom)`).

---

## 2. Implemented Improvements

1. **Unified Interactive Mobile "How It Works" (`src/components/motion/workflow-motion.tsx`):**
   - Added a compact mobile (`< lg`) 5-segment interactive progress bar (`Step X of 5 · <Stage>`) with live contextual explanation and Play/Pause toggle.
   - Added **Guest | Kitchen | Counter** segmented tabs (`min-h-[42px]`) rendering **one demonstration panel at a time** on mobile while sharing the exact same live Table 4 session, order rounds, and running bill (`₹0 → ₹300 → ₹460`).
   - Automatically selects the relevant panel as stages advance (`Scan QR / Place order / Add round 2` → **Guest**, `Kitchen prep` → **Kitchen**, `UPI settle` → **Counter**), and allows manual tab switching without resetting shared state (pausing auto-progression on manual interaction).
   - Added **Previous / Replay / Next** (`min-h-[44px]`) controls below the active panel and reduced empty Kitchen state height on mobile (`h-[150px] lg:h-[204px]`).
   - Preserved the exact approved 3-column desktop workflow (`lg+`) and `prefers-reduced-motion` + viewport-intersection pause behavior via `useDemoTimeline`.

2. **Mobile Hero & Use Cases (`src/components/landing/home-editorial.tsx`):**
   - Preserved `"Every table. One live bill."`, primary trial CTA, live demo CTA, and hospitality running-bill visual.
   - Added a tighter mobile supporting paragraph (`sm:hidden`) while preserving the approved desktop copy (`hidden sm:block`), removed the repeated `14-day free trial` chip on mobile, and tightened top spacing + image aspect (`aspect-[4/3.6] sm:aspect-[16/11]`) so the product visual appears earlier.
   - Compacted mobile Use Cases section spacing and image aspect (`aspect-[16/10] sm:aspect-video`).

3. **Mobile Menu Import Before/After Tabs (`src/components/landing/import-live-demo.tsx`):**
   - Added an accessible **`Original Menu | Extracted Items`** segmented tab bar + `Replay` button on mobile (`< lg`) displaying one compact preview at a time while preserving the exact sample extraction animation, accurate prices, editable-row messaging, and desktop 2-column side-by-side view (`lg+`).

4. **Mobile Pricing Hierarchy & Editable Calculator (`src/components/landing/home-commercial.tsx`, `pricing-calculator.tsx`):**
   - Hid the introductory 4-row `<dl>` table on `< lg` (`hidden lg:block`) so mobile visitors immediately see **Headline → short trial/commission note → Standard plan → Pay Per Use plan → Interactive cost calculator → Tax & assisted onboarding**.
   - Upgraded `PricingCalculator` table & order counters from static `<span>` badges to accessible, editable numeric `<input type="number" inputMode="numeric">` fields synced with the range sliders, preserving all `BILLING_CONFIG` formulas and pre-tax / GST-inclusive comparisons untouched.

5. **Menu Templates, FAQ, Final CTA & Safe-Area Footer (`template-showcase.tsx`, `home-commercial.tsx`, `site-footer.tsx`, `site-header.tsx`):**
   - Verified `TemplateShowcaseGrid` already renders a compact mobile `Modern | Classic | Minimal` segmented switcher showing only the selected template.
   - Verified `scroll-mt-20` anchor offsets on landing sections and top safe-area support on `SiteHeader`.
   - Compacted mobile vertical spacing and added `pb-[max(2rem,env(safe-area-inset-bottom))]` safe-area padding in `SiteFooter`.

---

## 3. Modified Files

- `src/components/motion/workflow-motion.tsx` — Unified mobile 5-step How It Works demo with Guest/Kitchen/Counter segmented tabs, auto-panel selection, and Previous/Replay/Next controls.
- `src/components/landing/home-editorial.tsx` — Tightened mobile Hero copy/spacing/visual prominence and compact mobile Use Case cards.
- `src/components/landing/import-live-demo.tsx` — Mobile `Original Menu | Extracted Items` before/after tabs + Replay.
- `src/components/landing/home-commercial.tsx` — Mobile Pricing hierarchy placing Standard & Pay Per Use cards directly below the short intro.
- `src/components/landing/pricing-calculator.tsx` — Editable numeric inputs synced with table and order sliders.
- `src/components/layout/site-footer.tsx` — Compact mobile vertical spacing and safe-area bottom inset padding.
- `MOBILE_LANDING_REFINEMENT.md` — This report.

---

## 4. Verification & Performance Findings

| Check | Result | Notes |
| --- | --- | --- |
| `pnpm exec tsc --noEmit` | **PASSED (exit 0)** | Zero TypeScript errors. |
| `pnpm lint` | **PASSED (exit 0)** | Zero ESLint warnings/errors in any modified file. |
| Preservation Check | **Verified** | Dashboard, guest ordering app, billing backend, `BILLING_CONFIG`, SEO metadata/JSON-LD, GA4 events, Clarity, cookie consent, and desktop (`lg+`) landing layout were not modified. |
| Animation & Performance | **Verified in code** | `WorkflowMotion` and `ImportLiveDemo` use `IntersectionObserver` to pause/gate off-screen work, respect `prefers-reduced-motion`, and zero new dependencies were added. |
| Multi-Viewport Browser Screenshots (`320px`–`430px`, tablet & desktop) | **Not executed in this session** | Unsandboxed local browser/Playwright script execution was previously declined by user permission. |

---

## 5. Remaining Blockers

1. **Live Visual Review & Screenshots (`320px`, `360px`, `375px`, `390px`, `414px`, `430px`, tablet & desktop):** Please review the rendered mobile landing page sections directly in your browser (or approve running a Playwright capture pass) before final sign-off.
2. **Production Build:** Run `pnpm build` prior to deployment.
