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

export async function GET(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    const { searchParams } = new URL(request.url);
    const daysParam = Number(searchParams.get("days") || "14");
    const days = [7, 14, 30].includes(daysParam) ? daysParam : 14;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startDate = new Date(startOfToday);
    startDate.setDate(startDate.getDate() - (days - 1));

    const sevenDaysAgo = new Date(startOfToday);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const restaurantId = ctx.restaurant.id;

    // Consolidated 5 parallel SQL-aggregated queries instead of 8 queries + full row dump
    const [summaryRows, dailyRows, tables, tableGroupedCounts, deviceGrouped] =
      await Promise.all([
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
            TO_CHAR(DATE_TRUNC('day', "scannedAt" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
            COUNT(*)::bigint AS scans
          FROM "QRScanEvent"
          WHERE "restaurantId" = ${restaurantId}
            AND "scannedAt" >= ${startDate}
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
      ]);

    const summaryRow = summaryRows[0];
    const totalScans = Number(summaryRow?.total_scans ?? 0);
    const todayScans = Number(summaryRow?.today_scans ?? 0);
    const last7DaysScans = Number(summaryRow?.last7_scans ?? 0);
    const generalScansCount = Number(summaryRow?.general_scans ?? 0);

    // Build zero-filled daily scan trend series
    const dailyMap = new Map<string, number>();
    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, 0);
    }

    let periodScans = 0;
    for (const row of dailyRows) {
      const count = Number(row.scans);
      periodScans += count;
      if (dailyMap.has(row.day)) {
        dailyMap.set(row.day, count);
      }
    }

    const dailyTrends = Array.from(dailyMap.entries()).map(([date, scans]) => ({
      date,
      label: new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      }),
      scans,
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
      {
        name: "General Restaurant Menu",
        type: "GENERAL" as const,
        scans: generalScansCount,
      },
      ...tableStats.map((t) => ({
        name: `Table ${t.tableNumber}${t.label ? ` (${t.label})` : ""}`,
        type: "TABLE" as const,
        scans: t.scans,
      })),
    ]
      .sort((a, b) => b.scans - a.scans)
      .slice(0, 8);

    const deviceBreakdown = deviceGrouped.map((d) => ({
      device: d.deviceType,
      scans: d._count._all,
    }));

    return NextResponse.json({
      summary: {
        totalScans,
        todayScans,
        last7DaysScans,
        periodScans,
        days,
      },
      dailyTrends,
      tableStats,
      mostScannedQRs,
      deviceBreakdown,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
