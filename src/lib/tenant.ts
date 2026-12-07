import { cache } from "react";
import { NextResponse, after } from "next/server";
import { cookies } from "next/headers";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSubscriptionLive } from "@/lib/trial-guard";
import { hasVerifiedAdminMfaCookie } from "@/lib/admin-mfa";

export const ACTIVE_RESTAURANT_COOKIE = "menuqr_active_restaurant";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, message: string, code = "ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function scheduleBackground(fn: () => Promise<void>) {
  try {
    after(fn);
  } catch {
    void fn().catch(() => { });
  }
}

export const getAuthenticatedUser = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      mfaEnabled: true,
      createdAt: true,
    },
  });

  if (!user || !user.isActive) {
    return null;
  }

  return user;
});

/**
 * Single-query helper for DashboardLayout (replaces 2 sequential DB round-trips).
 */
export const getDashboardLayoutContext = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  const [userWithMemberships, cookieStore] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        memberships: {
          orderBy: { createdAt: "asc" },
          select: {
            restaurantId: true,
            role: true,
            restaurant: {
              select: {
                id: true,
                name: true,
                slug: true,
                currency: true,
                timezone: true,
                phone: true,
                address: true,
                isPublished: true,
                logoUrl: true,
                menuMode: true,
              },
            },
          },
        },
      },
    }),
    cookies().catch(() => null),
  ]);

  if (!userWithMemberships || !userWithMemberships.isActive) {
    return null;
  }

  const preferredId = cookieStore?.get(ACTIVE_RESTAURANT_COOKIE)?.value;
  const memberships = userWithMemberships.memberships;
  const activeMembership =
    (preferredId
      ? memberships.find((m) => m.restaurantId === preferredId)
      : undefined) ?? memberships[0] ?? null;

  return {
    user: {
      id: userWithMemberships.id,
      name: userWithMemberships.name,
      email: userWithMemberships.email,
      role: userWithMemberships.role,
    },
    memberships,
    activeMembership,
  };
});

export async function requireAuth() {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new ApiError(401, "Authentication required", "UNAUTHORIZED");
  }
  return user;
}

export async function requireSuperAdmin() {
  const user = await requireAuth();
  if (user.role !== "SUPER_ADMIN") {
    throw new ApiError(403, "Super admin access required", "FORBIDDEN");
  }
  if (user.mfaEnabled) {
    const mfaVerified = await hasVerifiedAdminMfaCookie(user.id);
    if (!mfaVerified) {
      throw new ApiError(
        403,
        "Multi-factor authentication verification required",
        "MFA_REQUIRED"
      );
    }
  }
  return user;
}

/**
 * Resolves the authorized restaurant context strictly from the authenticated user's
 * verified RestaurantMembership rows in PostgreSQL in ONE database round-trip.
 * Never trusts client-provided restaurant IDs without membership verification.
 */
export const requireRestaurantContext = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) {
    throw new ApiError(401, "Authentication required", "UNAUTHORIZED");
  }

  const [userRecord, cookieStore] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        memberships: {
          orderBy: { createdAt: "asc" },
          include: {
            restaurant: {
              include: {
                subscription: {
                  include: { plan: true },
                },
              },
            },
          },
        },
      },
    }),
    cookies().catch(() => null),
  ]);

  if (!userRecord || !userRecord.isActive) {
    throw new ApiError(401, "Authentication required", "UNAUTHORIZED");
  }

  const preferredRestaurantId = cookieStore?.get(ACTIVE_RESTAURANT_COOKIE)?.value;
  const memberships = userRecord.memberships;

  if (memberships.length === 0) {
    throw new ApiError(
      404,
      "No restaurant found for this account. Complete onboarding first.",
      "NO_RESTAURANT"
    );
  }

  const activeMembership =
    (preferredRestaurantId
      ? memberships.find((m) => m.restaurantId === preferredRestaurantId)
      : undefined) ?? memberships[0];

  const restaurant = activeMembership.restaurant;

  // Automate trial expiry without blocking the read path
  if (
    restaurant.subscription &&
    restaurant.subscription.status === "TRIALING" &&
    restaurant.subscription.trialEndsAt &&
    restaurant.subscription.trialEndsAt < new Date()
  ) {
    const expiredSubId = restaurant.subscription.id;
    restaurant.subscription = {
      ...restaurant.subscription,
      status: "EXPIRED",
    };
    scheduleBackground(async () => {
      await prisma.subscription
        .update({
          where: { id: expiredSubId },
          data: { status: "EXPIRED" },
        })
        .catch(() => { });
    });
  }

  const user = {
    id: userRecord.id,
    name: userRecord.name,
    email: userRecord.email,
    role: userRecord.role,
    isActive: userRecord.isActive,
    createdAt: userRecord.createdAt,
  };

  return {
    user,
    membership: activeMembership,
    restaurant,
    allRestaurants: memberships.map((m) => ({
      id: m.restaurant.id,
      name: m.restaurant.name,
      slug: m.restaurant.slug,
      role: m.role,
    })),
  };
});

/**
 * Ensures the restaurant's trial or paid subscription is currently active before
 * allowing mutations (adding dishes/categories/tables) or QR code downloads.
 */
export function assertActiveSubscription(
  ctx: Awaited<ReturnType<typeof requireRestaurantContext>>
): void {
  if (ctx.user.role === "SUPER_ADMIN") return;
  if (!isSubscriptionLive(ctx.restaurant.subscription)) {
    throw new ApiError(
      403,
      "Your 14-day free trial or subscription has expired. Upgrade your plan in Settings to continue.",
      "SUBSCRIPTION_EXPIRED"
    );
  }
}

/**
 * Enforces tenant membership role (OWNER / MANAGER / STAFF) on sensitive routes.
 * SUPER_ADMIN always bypasses tenant membership checks.
 */
export function requireRestaurantRole(
  ctx: Awaited<ReturnType<typeof requireRestaurantContext>>,
  allowedRoles: Array<"OWNER" | "MANAGER" | "STAFF">
): void {
  if (ctx.user.role === "SUPER_ADMIN") return;
  if (!allowedRoles.includes(ctx.membership.role)) {
    throw new ApiError(
      403,
      "You do not have permission to perform this action for this restaurant.",
      "INSUFFICIENT_ROLE"
    );
  }
}

export function handleApiError(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.status }
    );
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message || "Invalid request payload",
        code: "VALIDATION_ERROR",
        issues: error.issues,
      },
      { status: 400 }
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const target = Array.isArray(error.meta?.target)
        ? error.meta.target.join(", ")
        : "field";
      return NextResponse.json(
        { error: `A record with this ${target} already exists.`, code: "CONFLICT" },
        { status: 409 }
      );
    }
    if (error.code === "P2025") {
      return NextResponse.json(
        { error: "Requested record was not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }
  }

  console.error("[API Error]", error);
  return NextResponse.json(
    { error: "An unexpected server error occurred.", code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}
