import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";

interface DailyRegRow {
  day: string;
  registrations: bigint;
}

// Throttle background expired-trial sync to at most once every 5 minutes
let lastTrialSyncAt = 0;
const TRIAL_SYNC_INTERVAL_MS = 5 * 60 * 1000;

function parseRange(raw: string | null): { key: "7d" | "30d" | "90d" | "all"; days: number | null } {
  if (raw === "7d") return { key: "7d", days: 7 };
  if (raw === "90d") return { key: "90d", days: 90 };
  if (raw === "all") return { key: "all", days: null };
  return { key: "30d", days: 30 };
}

export async function GET(request: Request) {
  try {
    await requireSuperAdmin();

    const { searchParams } = new URL(request.url);
    const range = parseRange(searchParams.get("range"));

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const rangeStart = range.days
      ? new Date(startOfToday.getTime() - (range.days - 1) * 24 * 60 * 60 * 1000)
      : null;
    const trendDays = range.days ?? 30;
    const trendStart = new Date(startOfToday.getTime() - (trendDays - 1) * 24 * 60 * 60 * 1000);
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Non-blocking throttled expired-trial sweep
    if (Date.now() - lastTrialSyncAt > TRIAL_SYNC_INTERVAL_MS) {
      lastTrialSyncAt = Date.now();
      const sweepNow = new Date();
      try {
        after(async () => {
          await prisma.subscription
            .updateMany({
              where: { status: "TRIALING", trialEndsAt: { lt: sweepNow } },
              data: { status: "EXPIRED" },
            })
            .catch(() => {});
        });
      } catch {
        // Ignore outside request context
      }
    }

    const [
      statusCounts,
      activeSubscriptions,
      trialRestaurantsCount,
      totalSubscriptionsCount,
      totalUsers,
      totalScans,
      newRestaurantsInRange,
      paidUsageInvoicesAgg,
      paidSubPaymentsAgg,
      failedSubPayments,
      overdueInvoices,
      merchantFoodGmvAgg,
      restaurantsWithDishes,
      publishedUsableMenus,
      restaurantsWithCompletedOrder,
      expiringTrials,
      zeroDishRestaurants,
      suspendedList,
      dailyRegRows,
      latestRestaurants,
    ] = await Promise.all([
      prisma.restaurant.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      // Paying subscriptions (ACTIVE only — never counts trials!)
      prisma.subscription.findMany({
        where: { status: "ACTIVE" },
        select: {
          restaurantId: true,
          billingCycle: true,
          plan: { select: { monthlyPrice: true, yearlyPrice: true } },
        },
      }),
      prisma.subscription.count({
        where: {
          status: "TRIALING",
          OR: [{ trialEndsAt: null }, { trialEndsAt: { gte: now } }],
        },
      }),
      prisma.subscription.count(),
      prisma.user.count(),
      prisma.qRScanEvent.count(),
      prisma.restaurant.count({
        where: rangeStart ? { createdAt: { gte: rangeStart } } : undefined,
      }),
      prisma.payPerUseInvoice.aggregate({
        where: {
          status: "PAID",
          ...(rangeStart ? { paidAt: { gte: rangeStart } } : {}),
        },
        _sum: { totalAmount: true },
        _count: { _all: true },
      }),
      prisma.subscriptionPayment.aggregate({
        where: {
          status: "PAID",
          ...(rangeStart ? { createdAt: { gte: rangeStart } } : {}),
        },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.subscriptionPayment.findMany({
        where: { status: { in: ["FAILED", "PAST_DUE"] } },
        take: 10,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          amount: true,
          status: true,
          createdAt: true,
          restaurant: { select: { id: true, name: true, slug: true } },
        },
      }),
      prisma.payPerUseInvoice.findMany({
        where: { status: "OVERDUE" },
        take: 10,
        orderBy: { dueDate: "asc" },
        select: {
          id: true,
          invoiceNumber: true,
          totalAmount: true,
          dueDate: true,
          restaurant: { select: { id: true, name: true, slug: true } },
        },
      }),
      // Merchant Food GMV — explicitly separate from Tablory SaaS revenue!
      prisma.order.aggregate({
        where: {
          status: "COMPLETED",
          ...(rangeStart ? { createdAt: { gte: rangeStart } } : {}),
        },
        _sum: { totalAmount: true },
        _count: { _all: true },
      }),
      prisma.restaurant.count({
        where: { menuItems: { some: {} } },
      }),
      // Never label a zero-item menu ready/usable
      prisma.restaurant.count({
        where: { isPublished: true, menuItems: { some: {} } },
      }),
      prisma.restaurant.count({
        where: { orders: { some: { status: "COMPLETED" } } },
      }),
      prisma.subscription.findMany({
        where: {
          status: "TRIALING",
          trialEndsAt: { gte: now, lte: sevenDaysFromNow },
        },
        orderBy: { trialEndsAt: "asc" },
        take: 8,
        select: {
          trialEndsAt: true,
          restaurant: { select: { id: true, name: true, slug: true } },
        },
      }),
      prisma.restaurant.findMany({
        where: {
          status: "ACTIVE",
          menuItems: { none: {} },
        },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, name: true, slug: true, isPublished: true, createdAt: true },
      }),
      prisma.restaurant.findMany({
        where: { status: "SUSPENDED" },
        orderBy: { updatedAt: "desc" },
        take: 6,
        select: { id: true, name: true, slug: true, updatedAt: true },
      }),
      prisma.$queryRaw<DailyRegRow[]>`
        SELECT
          TO_CHAR(DATE_TRUNC('day', "createdAt" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
          COUNT(*)::bigint AS registrations
        FROM "Restaurant"
        WHERE "createdAt" >= ${trendStart}
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      prisma.restaurant.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        include: {
          subscription: { include: { plan: true } },
          _count: { select: { menuItems: true, tables: true, scanEvents: true, orders: true } },
        },
      }),
    ]);

    let activeRestaurants = 0;
    let suspendedRestaurants = 0;
    let inactiveRestaurants = 0;
    for (const row of statusCounts) {
      if (row.status === "ACTIVE") activeRestaurants = row._count._all;
      else if (row.status === "SUSPENDED") suspendedRestaurants = row._count._all;
      else if (row.status === "INACTIVE") inactiveRestaurants = row._count._all;
    }
    const totalRestaurants = activeRestaurants + suspendedRestaurants + inactiveRestaurants;

    // Normalize MRR cleanly: MONTHLY = monthlyPrice, YEARLY = yearlyPrice / 12
    let mrrInr = 0;
    for (const sub of activeSubscriptions) {
      if (sub.billingCycle === "YEARLY") {
        mrrInr += Number(sub.plan.yearlyPrice) / 12;
      } else {
        mrrInr += Number(sub.plan.monthlyPrice);
      }
    }
    mrrInr = Math.round(mrrInr * 100) / 100;
    const arrInr = Math.round(mrrInr * 12 * 100) / 100;
    const payingRestaurants = activeSubscriptions.length;

    const usageRevenueInr = Number(paidUsageInvoicesAgg._sum.totalAmount ?? 0);
    const subscriptionCollectionsInr = Number(paidSubPaymentsAgg._sum.amount ?? 0);
    const merchantFoodGmvInr = Number(merchantFoodGmvAgg._sum.totalAmount ?? 0);
    const completedOrdersInRange = merchantFoodGmvAgg._count._all;

    const failedPaymentCount = failedSubPayments.length + overdueInvoices.length;
    const failedPaymentAmountInr =
      failedSubPayments.reduce((s, p) => s + Number(p.amount), 0) +
      overdueInvoices.reduce((s, i) => s + Number(i.totalAmount), 0);

    const trialToPaidRate =
      totalSubscriptionsCount > 0
        ? Math.round((payingRestaurants / totalSubscriptionsCount) * 1000) / 10
        : null;

    const activationRate =
      totalRestaurants > 0
        ? Math.round((publishedUsableMenus / totalRestaurants) * 1000) / 10
        : null;

    const dailyMap = new Map<string, number>();
    for (let i = 0; i < trendDays; i++) {
      const d = new Date(trendStart);
      d.setDate(d.getDate() + i);
      dailyMap.set(d.toISOString().slice(0, 10), 0);
    }
    for (const r of dailyRegRows) {
      if (dailyMap.has(r.day)) {
        dailyMap.set(r.day, Number(r.registrations));
      }
    }
    const registrationTrends = Array.from(dailyMap.entries()).map(([date, count]) => ({
      date,
      label: new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      }),
      registrations: count,
    }));

    return NextResponse.json({
      range: range.key,
      timezone: "UTC / IST",
      metrics: {
        totalRestaurants,
        activeRestaurants,
        trialRestaurants: trialRestaurantsCount,
        payingRestaurants,
        suspendedRestaurants,
        inactiveRestaurants,
        newRestaurantsInRange,
        totalUsers,
        totalScans,
        mrrInr,
        arrInr,
        usageRevenueInr,
        subscriptionCollectionsInr,
        failedPaymentCount,
        failedPaymentAmountInr,
        merchantFoodGmvInr,
        completedOrdersInRange,
        trialToPaidRate,
        trialToPaidDenominator: totalSubscriptionsCount,
        activationRate,
        activationDenominator: totalRestaurants,
        upcomingTrialExpirationsCount: expiringTrials.length,
      },
      funnel: [
        { step: "Registered users", count: totalUsers },
        { step: "Restaurants created", count: totalRestaurants },
        { step: "Added ≥1 dish", count: restaurantsWithDishes },
        { step: "Usable published menu", count: publishedUsableMenus },
        { step: "First completed order", count: restaurantsWithCompletedOrder },
        { step: "Paying subscription", count: payingRestaurants },
      ],
      attention: {
        expiringTrials: expiringTrials.map((e) => ({
          restaurantId: e.restaurant.id,
          restaurantName: e.restaurant.name,
          slug: e.restaurant.slug,
          trialEndsAt: e.trialEndsAt,
        })),
        zeroDishRestaurants,
        failedPayments: [
          ...failedSubPayments.map((p) => ({
            id: p.id,
            kind: "SUBSCRIPTION" as const,
            restaurantId: p.restaurant.id,
            restaurantName: p.restaurant.name,
            amountInr: Number(p.amount),
            timestamp: p.createdAt,
          })),
          ...overdueInvoices.map((inv) => ({
            id: inv.id,
            kind: "PAY_PER_USE_OVERDUE" as const,
            restaurantId: inv.restaurant.id,
            restaurantName: inv.restaurant.name,
            amountInr: Number(inv.totalAmount),
            timestamp: inv.dueDate,
          })),
        ],
        suspendedRestaurants: suspendedList,
      },
      registrationTrends,
      latestRestaurants,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
