import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

function isPrimaryAppHost(host: string): boolean {
  const clean = host.toLowerCase().replace(/:\d+$/, "");
  return (
    !clean ||
    clean === "localhost" ||
    clean === "127.0.0.1" ||
    clean === "tablory.online" ||
    clean === "www.tablory.online" ||
    clean.endsWith(".vercel.app")
  );
}

export default auth(async (req) => {
  const { pathname } = req.nextUrl;
  const host = req.headers.get("host") || "";

  // White-label custom domain routing for public guest menus (e.g. menu.restaurant.com -> /menu/<slug>)
  if (!isPrimaryAppHost(host) && (pathname === "/" || pathname.startsWith("/t/"))) {
    try {
      const resolveUrl = new URL(
        `/api/internal/resolve-domain?host=${encodeURIComponent(host)}`,
        req.nextUrl.origin
      );
      const res = await fetch(resolveUrl.toString(), { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as { slug?: string | null };
        if (json.slug) {
          const targetPath =
            pathname === "/"
              ? `/menu/${json.slug}`
              : `/menu/${json.slug}${pathname}`;
          return NextResponse.rewrite(new URL(targetPath, req.url));
        }
      }
    } catch {
      // Fall through to normal routing if domain lookup fails
    }
  }

  const session = req.auth;
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isAdminRoute = pathname.startsWith("/admin");
  const isOwnerRoute =
    pathname.startsWith("/dashboard") || pathname.startsWith("/onboarding");

  if (isAdminRoute) {
    if (!session?.user) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    if (session.user.role !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  }

  if (isOwnerRoute) {
    if (!session?.user) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    return NextResponse.next();
  }

  if (isAuthPage && session?.user) {
    if (session.user.role === "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/",
    "/t/:path*",
    "/dashboard/:path*",
    "/onboarding/:path*",
    "/admin/:path*",
    "/login",
    "/register",
  ],
};
