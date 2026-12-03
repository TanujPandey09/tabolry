export const GA_MEASUREMENT_ID = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "").trim();
export const GTM_CONTAINER_ID = (process.env.NEXT_PUBLIC_GTM_ID ?? "").trim();
export const CLARITY_PROJECT_ID = (process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID ?? "").trim();

const GA_MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]+$/;
const GTM_CONTAINER_ID_PATTERN = /^GTM-[A-Z0-9]+$/;
const CLARITY_PROJECT_ID_PATTERN = /^[A-Za-z0-9]{6,32}$/;

const EXCLUDED_ROUTE_PREFIXES = [
  "/api",
  "/admin",
  "/dashboard",
  "/login",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/menu",
  "/onboarding",
  "/checkout",
  "/pay",
  "/payment",
  "/_next",
] as const;

const INCLUDED_ROUTES = [
  "/",
  "/contact",
  "/demo",
  "/features",
  "/pricing",
  "/product",
  "/register",
  "/privacy",
  "/cookies",
  "/terms",
  "/refund-policy",
] as const;

// Microsoft Clarity session recording must exclude auth/registration forms too.
const CLARITY_INCLUDED_ROUTES = [
  "/",
  "/contact",
  "/demo",
  "/features",
  "/pricing",
  "/product",
  "/privacy",
  "/cookies",
  "/terms",
  "/refund-policy",
] as const;

// Authenticated SaaS owner acquisition milestones allowed to emit explicit
// conversion events (without automatic page_view or guest telemetry).
const CONVERSION_MILESTONE_ROUTES = [
  "/onboarding",
  "/dashboard/settings",
] as const;

function normalizePath(pathname: string | null | undefined) {
  const cleanPath = (pathname ?? "/").split("?")[0] || "/";
  return cleanPath.length > 1 ? cleanPath.replace(/\/+$/, "") : cleanPath;
}

export function normalizeMarketingPath(pathname: string | null | undefined) {
  return normalizePath(pathname);
}

export function isGaEnabled() {
  return (
    process.env.NODE_ENV === "production" &&
    GA_MEASUREMENT_ID_PATTERN.test(GA_MEASUREMENT_ID)
  );
}

export function isGtmEnabled() {
  return (
    process.env.NODE_ENV === "production" &&
    GTM_CONTAINER_ID_PATTERN.test(GTM_CONTAINER_ID)
  );
}

export function isClarityEnabled() {
  return (
    process.env.NODE_ENV === "production" &&
    CLARITY_PROJECT_ID_PATTERN.test(CLARITY_PROJECT_ID)
  );
}

export function isProductionTrackingEnabled() {
  return isGaEnabled() || isGtmEnabled() || isClarityEnabled();
}

export function isGuestMenuRoute(pathname: string | null | undefined) {
  const path = normalizePath(pathname);
  return path === "/menu" || path.startsWith("/menu/");
}

export function isMarketingRoute(pathname: string | null | undefined) {
  const path = normalizePath(pathname);

  if (
    EXCLUDED_ROUTE_PREFIXES.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    )
  ) {
    return false;
  }

  return (INCLUDED_ROUTES as readonly string[]).includes(path);
}

export function isClarityMarketingRoute(pathname: string | null | undefined) {
  const path = normalizePath(pathname);

  if (
    EXCLUDED_ROUTE_PREFIXES.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    )
  ) {
    return false;
  }

  return (CLARITY_INCLUDED_ROUTES as readonly string[]).includes(path);
}

export function isConversionMilestoneRoute(pathname: string | null | undefined) {
  const path = normalizePath(pathname);
  if (isGuestMenuRoute(path)) return false;
  return (CONVERSION_MILESTONE_ROUTES as readonly string[]).includes(path);
}

export function isAcquisitionEventRoute(pathname: string | null | undefined) {
  return isMarketingRoute(pathname) || isConversionMilestoneRoute(pathname);
}
