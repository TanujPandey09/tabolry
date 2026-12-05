import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantContext, handleApiError } from "@/lib/tenant";

interface ScanSummaryRow {
  total_scans: bigint;
  today_scans: bigint;
  last7_scans: bigint;
  general_scans: bigint;
}

interface DailyScanRow {
  day: string;
  scans: bigint;
}

interface DailySalesRow {
  day: string;
  collected_sales: string;
  orders_count: bigint;
}

function getDateKeyInTz(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }
}

export async function GET(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    const { searchParams } = new URL(request.url);
    const periodParam = searchParams.get("period");
    const daysParam = Number(searchParams.get("days") || "14");

    const period =
      periodParam && ["today", "yesterday", "7d", "30d"].includes(periodParam)
        ? (periodParam as "today" | "yesterday" | "7d" | "30d")
        : null;

    const days =
      period === "today"
        ? 1
        : period === "yesterday"
          ? 1
          : period === "7d"
            ? 7
            : period === "30d"
              ? 30
              : [7, 14, 30].includes(daysParam)
                ? daysParam
                : 14;

    const timeZone =
      (ctx.restaurant as { timezone?: string | null }).timezone || "Asia/Kolkata";
    const now = new Date();
    const todayKey = getDateKeyInTz(now, timeZone);

    // Compute inclusive start/end UTC boundaries anchored to the restaurant's calendar day
    const startOfToday = new Date(`${todayKey}T00:00:00.000Z`);
    const rangeEnd =
      period === "yesterday"
        ? new Date(startOfToday.getTime() - 1)
        : new Date(now.getTime() + 1000);

    const rangeStart = new Date(startOfToday);
    if (period === "yesterday") {
      rangeStart.setUTCDate(rangeStart.getUTCDate() - 1);
    } else {
      rangeStart.setUTCDate(rangeStart.getUTCDate() - (days - 1));
    }

    const sevenDaysAgo = new Date(startOfToday);
    sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

    const restaurantId = ctx.restaurant.id;

    const [
      summaryRows,
      dailyRows,
      tables,
      tableGroupedCounts,
      deviceGrouped,
      dailySalesRows,
      periodOrdersAgg,
      periodPaidAgg,
      openSessionsCount,
      unpaidOrdersAgg,
      liveStatusGrouped,
      recentOrders,
    ] = await Promise.all([
      prisma.$queryRaw<ScanSummaryRow[]>`
        SELECT
          COUNT(*)::bigint AS total_scans,
          COUNT(*) FILTER (WHERE "scannedAt" >= ${startOfToday})::bigint AS today_scans,
          COUNT(*) FILTER (WHERE "scannedAt" >= ${sevenDaysAgo})::bigint AS last7_scans,
          COUNT(*) FILTER (WHERE "tableId" IS NULL)::bigint AS general_scans
        FROM "QRScanEvent"
        WHERE "restaurantId" = ${restaurantId}
      `,
      prisma.$queryRaw<DailyScanRow[]>`
        SELECT
          TO_CHAR(DATE_TRUNC('day', "scannedAt" AT TIME ZONE ${timeZone}), 'YYYY-MM-DD') AS day,
          COUNT(*)::bigint AS scans
        FROM "QRScanEvent"
        WHERE "restaurantId" = ${restaurantId}
          AND "scannedAt" >= ${rangeStart}
          AND "scannedAt" <= ${rangeEnd}
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      prisma.restaurantTable.findMany({
        where: { restaurantId },
        select: { id: true, tableNumber: true, label: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.qRScanEvent.groupBy({
        by: ["tableId"],
        where: { restaurantId, tableId: { not: null } },
        _count: { _all: true },
      }),
      prisma.qRScanEvent.groupBy({
        by: ["deviceType"],
        where: { restaurantId },
        _count: { _all: true },
      }),
      prisma.$queryRaw<DailySalesRow[]>`
        SELECT
          TO_CHAR(DATE_TRUNC('day', "createdAt" AT TIME ZONE ${timeZone}), 'YYYY-MM-DD') AS day,
          COALESCE(SUM(CASE WHEN "paymentStatus" = 'PAID' THEN "totalAmount" ELSE 0 END), 0)::text AS collected_sales,
          COUNT(*)::bigint AS orders_count
        FROM "Order"
        WHERE "restaurantId" = ${restaurantId}
          AND "status" != 'CANCELLED'
          AND "createdAt" >= ${rangeStart}
          AND "createdAt" <= ${rangeEnd}
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      prisma.order.aggregate({
        where: {
          restaurantId,
          status: { not: "CANCELLED" },
          createdAt: { gte: rangeStart, lte: rangeEnd },
        },
        _count: { _all: true },
      }),
      prisma.order.aggregate({
        where: {
          restaurantId,
          status: { not: "CANCELLED" },
          paymentStatus: "PAID",
          createdAt: { gte: rangeStart, lte: rangeEnd },
        },
        _sum: { totalAmount: true },
        _count: { _all: true },
      }),
      prisma.tableSession.count({
        where: { restaurantId, status: "ACTIVE" },
      }),
      prisma.order.aggregate({
        where: {
          restaurantId,
          status: { not: "CANCELLED" },
          paymentStatus: { not: "PAID" },
        },
        _sum: { totalAmount: true },
        _count: { _all: true },
      }),
      prisma.order.groupBy({
        by: ["status"],
        where: {
          restaurantId,
          status: { in: ["PENDING", "CONFIRMED", "PREPARING", "SERVED"] },
        },
        _count: { _all: true },
      }),
      prisma.order.findMany({
        where: { restaurantId, status: { not: "CANCELLED" } },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentStatus: true,
          orderType: true,
          totalAmount: true,
          createdAt: true,
          table: { select: { tableNumber: true } },
        },
      }),
    ]);

    const summaryRow = summaryRows[0];
    const totalScans = Number(summaryRow?.total_scans ?? 0);
    const todayScans = Number(summaryRow?.today_scans ?? 0);
    const last7DaysScans = Number(summaryRow?.last7_scans ?? 0);
    const generalScansCount = Number(summaryRow?.general_scans ?? 0);

    // Build zero-filled daily trend series
    const dailyMap = new Map<string, { scans: number; collectedSales: number; orders: number }>();
    for (let i = 0; i < days; i++) {
      const d = new Date(rangeStart);
      d.setUTCDate(d.getUTCDate() + i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, { scans: 0, collectedSales: 0, orders: 0 });
    }

    let periodScans = 0;
    for (const row of dailyRows) {
      const count = Number(row.scans);
      periodScans += count;
      const entry = dailyMap.get(row.day);
      if (entry) entry.scans = count;
    }

    for (const row of dailySalesRows) {
      const entry = dailyMap.get(row.day);
      if (entry) {
        entry.collectedSales = Number(row.collected_sales || 0);
        entry.orders = Number(row.orders_count || 0);
      }
    }

    const dailyTrends = Array.from(dailyMap.entries()).map(([date, val]) => ({
      date,
      label: new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }),
      scans: val.scans,
      collectedSales: val.collectedSales,
      orders: val.orders,
    }));

    const tableCountMap = new Map<string, number>();
    for (const row of tableGroupedCounts) {
      if (row.tableId) {
        tableCountMap.set(row.tableId, row._count._all);
      }
    }

    const tableStats = tables
      .map((t) => ({
        tableId: t.id,
        tableNumber: t.tableNumber,
        label: t.label,
        scans: tableCountMap.get(t.id) || 0,
      }))
      .sort((a, b) => b.scans - a.scans);

    const mostScannedQRs = [
      { name: "General Menu QR", type: "GENERAL" as const, scans: generalScansCount },
      ...tableStats.map((t) => ({
        name: `Table ${t.tableNumber}${t.label ? ` (${t.label})` : ""}`,
        type: "TABLE" as const,
        scans: t.scans,
      })),
    ]
      .sort((a, b) => b.scans - a.scans)
      .slice(0, 8);

    const deviceBreakdown = deviceGrouped
      .map((row) => ({
        device: row.deviceType || "Unknown",
        scans: row._count._all,
      }))
      .sort((a, b) => b.scans - a.scans);

    const liveQueue = {
      PENDING: 0,
      CONFIRMED: 0,
      PREPARING: 0,
      SERVED: 0,
    };
    for (const row of liveStatusGrouped) {
      if (row.status in liveQueue) {
        const countObj = row._count as { _all?: number } | undefined;
        liveQueue[row.status as keyof typeof liveQueue] = countObj?._all ?? 0;
      }
    }

    const collectedSales = Number(periodPaidAgg._sum.totalAmount ?? 0);
    const paidOrdersCount = periodPaidAgg._count._all;
    const digitalOrdersCount = periodOrdersAgg._count._all;

    return NextResponse.json({
      timezone: timeZone,
      menuMode: (ctx.restaurant as { menuMode?: string }).menuMode || "ORDERING",
      summary: {
        totalScans,
        todayScans,
        last7DaysScans,
        periodScans,
        days,
      },
      sales: {
        collectedSales,
        paidOrdersCount,
        digitalOrdersCount,
        averageOrderValue:
          paidOrdersCount > 0 ? Math.round((collectedSales / paidOrdersCount) * 100) / 100 : 0,
      },
      operations: {
        occupiedTables: openSessionsCount,
        totalTables: tables.length,
        paymentDue: Number(unpaidOrdersAgg._sum.totalAmount ?? 0),
        unpaidOrdersCount: unpaidOrdersAgg._count._all,
        liveQueue,
      },
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        paymentStatus: o.paymentStatus,
        orderType: o.orderType,
        totalAmount: Number(o.totalAmount),
        tableNumber: o.table?.tableNumber ?? null,
        createdAt: o.createdAt.toISOString(),
      })),
      dailyTrends,
      tableStats,
      mostScannedQRs,
      deviceBreakdown,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
