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

export async function GET() {
  try {
    await requireSuperAdmin();

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thirtyDaysAgo = new Date(startOfToday);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);

    // Non-blocking throttled expired-trial sweep (never blocks GET latency)
    if (Date.now() - lastTrialSyncAt > TRIAL_SYNC_INTERVAL_MS) {
      lastTrialSyncAt = Date.now();
      const sweepNow = new Date();
      try {
        after(async () => {
          await prisma.subscription
            .updateMany({
              where: {
                status: "TRIALING",
                trialEndsAt: { lt: sweepNow },
              },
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
      trialRestaurants,
      totalUsers,
      totalScans,
      dailyRegRows,
      latestRestaurants,
    ] = await Promise.all([
      prisma.restaurant.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.subscription.count({
        where: {
          status: "TRIALING",
          OR: [{ trialEndsAt: null }, { trialEndsAt: { gte: now } }],
        },
      }),
      prisma.user.count(),
      prisma.qRScanEvent.count(),
      prisma.$queryRaw<DailyRegRow[]>`
        SELECT
          TO_CHAR(DATE_TRUNC('day', "createdAt" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
          COUNT(*)::bigint AS registrations
        FROM "Restaurant"
        WHERE "createdAt" >= ${thirtyDaysAgo}
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      prisma.restaurant.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          subscription: { include: { plan: true } },
          _count: { select: { menuItems: true, tables: true, scanEvents: true } },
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

    const dailyMap = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      const d = new Date(thirtyDaysAgo);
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
      metrics: {
        totalRestaurants,
        activeRestaurants,
        trialRestaurants,
        suspendedRestaurants,
        inactiveRestaurants,
        totalUsers,
        totalScans,
      },
      registrationTrends,
      latestRestaurants,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
