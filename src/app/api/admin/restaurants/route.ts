import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";
import type { Prisma } from "@prisma/client";

export async function GET(request: Request) {
  try {
    await requireSuperAdmin();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status")?.trim();
    const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || "50") || 50));

    const where: Prisma.RestaurantWhereInput = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { slug: { contains: search, mode: "insensitive" } },
        { city: { contains: search, mode: "insensitive" } },
      ];
    }
    if (status && ["ACTIVE", "SUSPENDED", "INACTIVE"].includes(status)) {
      where.status = status as "ACTIVE" | "SUSPENDED" | "INACTIVE";
    }

    const [restaurants, totalCount, plans] = await Promise.all([
      prisma.restaurant.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          memberships: {
            include: {
              user: { select: { id: true, name: true, email: true } },
            },
          },
          subscription: { include: { plan: true } },
          _count: {
            select: {
              categories: true,
              menuItems: true,
              tables: true,
              scanEvents: true,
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
      restaurants,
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
