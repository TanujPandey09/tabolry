export const GA_MEASUREMENT_ID = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "").trim();

const GA_MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]+$/;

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
  "/terms",
  "/refund-policy",
] as const;

function normalizePath(pathname: string | null | undefined) {
  const cleanPath = (pathname ?? "/").split("?")[0] || "/";
  return cleanPath.length > 1 ? cleanPath.replace(/\/+$/, "") : cleanPath;
}

export function normalizeMarketingPath(pathname: string | null | undefined) {
  return normalizePath(pathname);
}

export function isProductionTrackingEnabled() {
  return (
    process.env.NODE_ENV === "production" &&
    GA_MEASUREMENT_ID_PATTERN.test(GA_MEASUREMENT_ID)
  );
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
