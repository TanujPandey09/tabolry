# Tablory — Phase 5: Customer-Facing Guest Experience

**Date:** 2026-12-05
**Scope:** Audited and refined the guest-facing public menu (`src/components/menu/public-menu-view.tsx`) across `/menu/[slug]` and `/menu/[slug]/t/[token]`, preserving all restaurant-specific branding, 3 distinct templates (`MODERN`, `CLASSIC`, `MINIMAL`), 22+ Indian languages + RTL, server-authoritative multi-device table sessions, and direct merchant UPI workflow.

---

## 1. Template & Guest Experience Architecture

- **Three Distinct Templates Sharing One Data/Checkout Engine:**
  - **Modern (`MODERN`):** Photo-forward cards with restaurant accent colors and graceful text-first fallback for dishes without images.
  - **Classic (`CLASSIC`):** Editorial warm `#FAF7F2` surface with Playfair Display (`font-serif`) headings and structured dish layout.
  - **Minimal (`MINIMAL`):** High-speed, low-bandwidth scannable list (`divide-y`) for dhabas, QSRs, and hostels.
- **Operating-Mode Awareness:** View-Only mode hides cart, checkout, kitchen tracking, and payment controls while keeping search, dietary filters (`isPureVeg`-aware), and multilingual browsing intact.
- **Cart vs Running Bill Distinction:** Unsubmitted items stay in the client cart; submitted rounds hydrate from the server-authoritative `TableSession` (`tableToken`) across multiple guest devices and clear cleanly on session close.

---

## 2. Phase 5 Refinements Implemented

- **Direct Merchant UPI Clarity ([public-menu-view.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/components/menu/public-menu-view.tsx)):**
  - Upgraded the optional UTR reference input to `h-11` (`44px`) with a visible `#E7E2DD` border.
  - Clarified the customer button label to `"Notify Staff of UPI Payment"` with explicit helper copy (`"Payment stays awaiting confirmation until verified by restaurant staff."`), preserving strict separation between payment initiation and authoritative staff verification.
- **Code Hygiene:** Removed 4 unused icon imports (`Navigation`, `Clock`, `CreditCard`, `User`).

---

## 3. Modified Files

- [src/components/menu/public-menu-view.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/components/menu/public-menu-view.tsx)
- [PHASE_5_GUEST_EXPERIENCE.md](file:///d:/Personal%20projects/project/qrcode_mvp/PHASE_5_GUEST_EXPERIENCE.md)
