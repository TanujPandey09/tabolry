import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";

export async function GET(request: Request) {
  try {
    await requireSuperAdmin();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status")?.trim();
    const templateKey = searchParams.get("templateKey")?.trim();
    const dateFrom = searchParams.get("from")?.trim();
    const dateTo = searchParams.get("to")?.trim();
    const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || "25") || 25));

    const where: Prisma.EmailLogWhereInput = {};
    if (status && status !== "ALL") where.status = status;
    if (templateKey && templateKey !== "ALL") where.templateKey = templateKey;
    if (dateFrom || dateTo) {
      where.createdAt = {
        ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
        ...(dateTo ? { lte: new Date(`${dateTo}T23:59:59.999Z`) } : {}),
      };
    }
    if (search) {
      where.OR = [
        { templateKey: { contains: search, mode: "insensitive" } },
        { recipientMasked: { contains: search, mode: "insensitive" } },
        { subject: { contains: search, mode: "insensitive" } },
        { providerMessageId: { contains: search, mode: "insensitive" } },
        { errorCategory: { contains: search, mode: "insensitive" } },
      ];
    }

    const [
      logs,
      totalCount,
      queuedCount,
      acceptedCount,
      deliveredCount,
      failedCount,
      bouncedCount,
      complainedCount,
      distinctTemplates,
    ] = await Promise.all([
      prisma.emailLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          templateKey: true,
          recipientMasked: true,
          subject: true,
          status: true,
          providerMessageId: true,
          errorCategory: true,
          restaurantId: true,
          attemptCount: true,
          lastEventAt: true,
          canRetry: true,
          createdAt: true,
        },
      }),
      prisma.emailLog.count({ where }),
      prisma.emailLog.count({ where: { status: "QUEUED" } }),
      prisma.emailLog.count({ where: { status: "ACCEPTED" } }),
      prisma.emailLog.count({ where: { status: "DELIVERED" } }),
      prisma.emailLog.count({ where: { status: "FAILED" } }),
      prisma.emailLog.count({ where: { status: "BOUNCED" } }),
      prisma.emailLog.count({ where: { status: "COMPLAINED" } }),
      prisma.emailLog.findMany({
        distinct: ["templateKey"],
        select: { templateKey: true },
        orderBy: { templateKey: "asc" },
        take: 100,
      }),
    ]);

    return NextResponse.json({
      logs,
      summary: {
        queuedCount,
        acceptedCount,
        deliveredCount,
        failedCount,
        bouncedCount,
        complainedCount,
      },
      templateKeys: distinctTemplates.map((t) => t.templateKey),
      webhookConfigured: Boolean(process.env.RESEND_WEBHOOK_SECRET?.trim()),
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
