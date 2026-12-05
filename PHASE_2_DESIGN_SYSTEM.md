# Tablory — Phase 2: Application Shell & Unified Design System

**Date:** 2026-12-05
**Scope:** Shared semantic tokens, application shell, grouped navigation, shared UI primitives (`PageHeader`, `StatusBadge`, `Card`, `Input`), and consistent workspace chrome across all 10 authenticated dashboard routes. Public landing page, APIs, auth, database schema, and Phase 1 fixes were preserved untouched.

---

## 1. Semantic Design Tokens (`src/app/globals.css`)

| Token | Value | Purpose |
| --- | --- | --- |
| `--brand` | `#E15A2B` | Primary terracotta brand actions |
| `--brand-hover` | `#C94A1E` | Hover & accessible terracotta foreground |
| `--brand-subtle` | `#FDF0E9` | Restrained active sidebar & subtle highlight tint |
| `--background` | `#FAF8F5` | Warm Alabaster workspace canvas |
| `--surface` | `#FFFFFF` | Elevated card & sidebar surface |
| `--foreground` | `#18181B` | Primary obsidian text |
| `--text-secondary` | `#57534E` | Secondary body & nav text |
| `--text-muted` | `#78716C` | Captions, placeholders, group headers |
| `--border` | `#E7E2DD` | Subtle 1px warm border across cards, inputs & dividers |
| `--success` / `--warning` / `--destructive` / `--info` | `#059669` / `#D97706` / `#DC2626` / `#2563EB` | Semantic status indicators |

---

## 2. Shared Component Inventory

- **`PageHeader` ([page-header.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/components/ui/page-header.tsx)):** Reusable workspace header supporting `title` (`28–30px`, `font-semibold`), `description`, optional `breadcrumb`, `status`, `primaryAction`, and `secondaryActions`.
- **`StatusBadge` ([status-badge.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/components/ui/status-badge.tsx)):** Semantic status pill mapping existing backend enums (`PENDING`, `ACCEPTED`, `PREPARING`, `READY`, `SERVED`, `COMPLETED`, `PAID`, `UNPAID`, `CANCELLED`, `PUBLISHED`, `DRAFT`, `TRIAL`, `ACTIVE`, `EXPIRED`) with non-color-only text labels + indicator dot.
- **`Card` ([card.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/components/ui/card.tsx)):** Standardized to `rounded-xl` (`12px`), `border-[#E7E2DD]`, minimal shadow, and `#18181B` / `#57534E` typography.
- **`Input` ([input.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/components/ui/input.tsx)):** Upgraded from borderless `h-10` `#FAF8F5` to `h-11` (`44px`) crisp white surface with visible `border-[#E7E2DD]`, terracotta focus ring, and distinct disabled styling (`bg-[#FAF8F5]`).

---

## 3. Application Shell & Navigation Architecture

- **Desktop Sidebar (`w-64` / `256px`, [dashboard-shell.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/components/layout/dashboard-shell.tsx), [dashboard/layout.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/dashboard/layout.tsx)):**
  - **Workspace Identity:** Displays uploaded restaurant `logoUrl` with clean initial fallback, accessible truncation, `title` tooltip for long names, and secondary workspace type.
  - **Grouped Navigation:**
    - **Workspace:** Overview (`/dashboard`), Live Orders (`/dashboard/orders`)
    - **Menu & Service:** Menu Management (`/dashboard/menu`), Menu Categories (`/dashboard/categories`), Tables & QR Codes (`/dashboard/tables`), Menu Appearance (`/dashboard/appearance`)
    - **Insights:** Analytics (`/dashboard/analytics`)
    - **Management:** Restaurant Profile (`/dashboard/profile`), Billing (`/dashboard/billing`), Settings (`/dashboard/settings`)
  - **Active State:** Replaced oversized solid-black pills with restrained terracotta-tinted active items (`bg-[#FDF0E9] text-[#C94A1E]`, `h-10`, `20px` Solar Icons). Live Orders badge only appears when `orderingEnabled` is true and active orders `> 0`.
  - **Sidebar Footer:** `Open Guest Menu`, `Help & Support` (`/contact`), user avatar/name/email, and accessible labeled `Sign out` button.
- **Mobile Navigation:** Preserves thumb-first bottom tab bar (`Home`, `Orders`, `Menu`, `Tables`, `More`) + accessible `Escape`-closable bottom sheet drawer with `44px+` touch targets.

---

## 4. Modified Files

- [src/app/globals.css](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/globals.css)
- [src/components/ui/page-header.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/components/ui/page-header.tsx)
- [src/components/ui/status-badge.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/components/ui/status-badge.tsx)
- [src/components/ui/card.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/components/ui/card.tsx)
- [src/components/ui/input.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/components/ui/input.tsx)
- [src/app/dashboard/layout.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/app/dashboard/layout.tsx)
- [src/components/layout/dashboard-shell.tsx](file:///d:/Personal%20projects/project/qrcode_mvp/src/components/layout/dashboard-shell.tsx)
- [PHASE_2_DESIGN_SYSTEM.md](file:///d:/Personal%20projects/project/qrcode_mvp/PHASE_2_DESIGN_SYSTEM.md)

---

## 5. Remaining Inconsistencies & Next Steps

- Individual page-level content layouts (e.g., adopting `PageHeader` and `StatusBadge` inside Live Orders, Menu, Tables, Analytics, and Billing) are intentionally deferred to Phase 3 per the roadmap.
- Unresolved blockers: None.
