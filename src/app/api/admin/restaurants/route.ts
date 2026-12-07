import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";
import type { Prisma, SubscriptionStatus } from "@prisma/client";

const VALID_SUB_STATUSES: SubscriptionStatus[] = [
  "TRIALING",
  "ACTIVE",
  "EXPIRED",
  "SUSPENDED",
  "CANCELLED",
];

export async function GET(request: Request) {
  try {
    await requireSuperAdmin();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status")?.trim();
    const subscription = searchParams.get("subscription")?.trim();
    const onboarding = searchParams.get("onboarding")?.trim();
    const sort = searchParams.get("sort")?.trim() || "newest";
    const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || "25") || 25));

    const where: Prisma.RestaurantWhereInput = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { slug: { contains: search, mode: "insensitive" } },
        { city: { contains: search, mode: "insensitive" } },
        {
          memberships: {
            some: {
              user: {
                OR: [
                  { name: { contains: search, mode: "insensitive" } },
                  { email: { contains: search, mode: "insensitive" } },
                ],
              },
            },
          },
        },
      ];
    }

    if (status && ["ACTIVE", "SUSPENDED", "INACTIVE"].includes(status)) {
      where.status = status as "ACTIVE" | "SUSPENDED" | "INACTIVE";
    }

    if (subscription && VALID_SUB_STATUSES.includes(subscription as SubscriptionStatus)) {
      where.subscription = { status: subscription as SubscriptionStatus };
    }

    if (onboarding === "PUBLISHED") {
      where.isPublished = true;
      where.menuItems = { some: {} };
    } else if (onboarding === "DRAFT") {
      where.isPublished = false;
    } else if (onboarding === "ZERO_DISHES") {
      where.menuItems = { none: {} };
    }

    const orderBy: Prisma.RestaurantOrderByWithRelationInput =
      sort === "oldest"
        ? { createdAt: "asc" }
        : sort === "name"
          ? { name: "asc" }
          : sort === "orders"
            ? { orders: { _count: "desc" } }
            : { createdAt: "desc" };

    const [restaurants, totalCount, plans] = await Promise.all([
      prisma.restaurant.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          memberships: {
            orderBy: { createdAt: "asc" },
            include: {
              user: { select: { id: true, name: true, email: true } },
            },
          },
          subscription: { include: { plan: true } },
          orders: {
            take: 1,
            orderBy: { createdAt: "desc" },
            select: { createdAt: true },
          },
          _count: {
            select: {
              categories: true,
              menuItems: true,
              tables: { where: { isActive: true } },
              scanEvents: true,
              orders: { where: { status: "COMPLETED" } },
            },
          },
        },
      }),
      prisma.restaurant.count({ where }),
      prisma.subscriptionPlan.findMany({
        orderBy: { sortOrder: "asc" },
      }),
    ]);

    return NextResponse.json({
      restaurants: restaurants.map((r) => ({
        ...r,
        lastActivityAt: r.orders[0]?.createdAt ?? r.updatedAt,
        orders: undefined,
      })),
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      },
      plans: plans.map((p) => ({
        ...p,
        monthlyPrice: Number(p.monthlyPrice),
        yearlyPrice: Number(p.yearlyPrice),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
