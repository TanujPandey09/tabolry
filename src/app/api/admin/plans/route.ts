import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";
import { adminPlanSchema } from "@/lib/validators";
import { BILLING_CONFIG } from "@/lib/billing-config";
import { revalidatePlansCache } from "@/lib/menu-cache";
import { z } from "zod";

export async function GET() {
  try {
    await requireSuperAdmin();

    const [plans, activeSubCounts, payPerUseCount] = await Promise.all([
      prisma.subscriptionPlan.findMany({
        orderBy: { sortOrder: "asc" },
        include: {
          _count: { select: { subscriptions: true } },
        },
      }),
      prisma.subscription.groupBy({
        by: ["planId"],
        where: { status: "ACTIVE" },
        _count: { _all: true },
      }),
      prisma.restaurant.count({
        where: { billingModel: "PAY_PER_USE" },
      }),
    ]);

    const activeMap = new Map(activeSubCounts.map((r) => [r.planId, r._count._all]));

    return NextResponse.json({
      canonicalPricing: {
        currency: BILLING_CONFIG.currency,
        trialDays: BILLING_CONFIG.trialDays,
        graceDays: BILLING_CONFIG.graceDays,
        gstDeferred: BILLING_CONFIG.payPerUse.taxPercent === 0,
        taxPercent: BILLING_CONFIG.payPerUse.taxPercent,
        standard: BILLING_CONFIG.standard,
        payPerUse: {
          ...BILLING_CONFIG.payPerUse,
          activeRestaurantsCount: payPerUseCount,
        },
      },
      plans: plans.map((p) => ({
        ...p,
        monthlyPrice: Number(p.monthlyPrice),
        yearlyPrice: Number(p.yearlyPrice),
        isLegacy: p.code !== BILLING_CONFIG.standard.code,
        activePayingCount: activeMap.get(p.id) ?? 0,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

const createPlanSchema = adminPlanSchema.extend({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_]+$/, "Code must contain uppercase letters, numbers, or underscores"),
});

export async function POST(request: Request) {
  try {
    await requireSuperAdmin();
    const body = await request.json();
    const data = createPlanSchema.parse(body);

    const maxSort = await prisma.subscriptionPlan.aggregate({
      _max: { sortOrder: true },
    });

    const plan = await prisma.subscriptionPlan.create({
      data: {
        code: data.code,
        name: data.name,
        description: data.description || null,
        monthlyPrice: data.monthlyPrice,
        yearlyPrice: data.yearlyPrice,
        currency: "INR",
        trialDays: data.trialDays,
        maxRestaurants: data.maxRestaurants,
        maxTables: data.maxTables,
        maxMenuItems: data.maxMenuItems,
        features: data.features,
        isActive: data.isActive,
        sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
      },
    });

    revalidatePlansCache();

    return NextResponse.json(
      {
        plan: {
          ...plan,
          monthlyPrice: Number(plan.monthlyPrice),
          yearlyPrice: Number(plan.yearlyPrice),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
