export type QrTemplateStyle = "CLASSIC" | "MODERN" | "MINIMAL" | "LUXURY";

export interface TenantBrandingInput {
  name: string;
  slug: string;
  logoUrl?: string | null;
  coverImageUrl?: string | null;
  primaryColor?: string | null;
  template?: string | null;
  menuMode?: string | null;
}

export interface WhiteLabelEntitlements {
  canRemoveAttribution: boolean;
  canUseAdvancedQrTemplates: boolean;
  canUseCustomFavicon: boolean;
  canUseCustomDomain: boolean;
}

export interface ResolvedTenantBranding {
  displayName: string;
  slug: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  primaryColor: string;
  primaryForeground: "#FFFFFF" | "#18181B";
  menuTemplate: "MODERN" | "CLASSIC" | "MINIMAL";
  menuMode: "ORDERING" | "VIEW_ONLY";
  entitlements: WhiteLabelEntitlements;
  showPoweredByTablory: boolean;
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const DEFAULT_PRIMARY = "#E15A2B";

export function normalizeBrandHex(color?: string | null): string {
  if (!color) return DEFAULT_PRIMARY;
  const trimmed = color.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed.toUpperCase() : DEFAULT_PRIMARY;
}

/**
 * Computes WCAG relative luminance to select a readable foreground color.
 */
export function getAccessibleForeground(hexColor: string): "#FFFFFF" | "#18181B" {
  const safe = normalizeBrandHex(hexColor);
  const r = parseInt(safe.slice(1, 3), 16) / 255;
  const g = parseInt(safe.slice(3, 5), 16) / 255;
  const b = parseInt(safe.slice(5, 7), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.42 ? "#18181B" : "#FFFFFF";
}

/**
 * Centralized tenant branding resolver.
 * Keeps platform attribution truthful unless an explicit server-side entitlement is active.
 */
export function resolveTenantBranding(
  restaurant: TenantBrandingInput,
  entitlements?: Partial<WhiteLabelEntitlements>
): ResolvedTenantBranding {
  const primaryColor = normalizeBrandHex(restaurant.primaryColor);
  const resolvedEntitlements: WhiteLabelEntitlements = {
    canRemoveAttribution: Boolean(entitlements?.canRemoveAttribution),
    canUseAdvancedQrTemplates: Boolean(entitlements?.canUseAdvancedQrTemplates),
    canUseCustomFavicon: Boolean(entitlements?.canUseCustomFavicon),
    canUseCustomDomain: Boolean(entitlements?.canUseCustomDomain),
  };

  const menuTemplate =
    restaurant.template === "CLASSIC" || restaurant.template === "MINIMAL"
      ? restaurant.template
      : "MODERN";

  const menuMode = restaurant.menuMode === "VIEW_ONLY" ? "VIEW_ONLY" : "ORDERING";

  return {
    displayName: restaurant.name.trim() || "Restaurant",
    slug: restaurant.slug,
    logoUrl: restaurant.logoUrl || null,
    coverImageUrl: restaurant.coverImageUrl || null,
    primaryColor,
    primaryForeground: getAccessibleForeground(primaryColor),
    menuTemplate,
    menuMode,
    entitlements: resolvedEntitlements,
    showPoweredByTablory: !resolvedEntitlements.canRemoveAttribution,
  };
}
