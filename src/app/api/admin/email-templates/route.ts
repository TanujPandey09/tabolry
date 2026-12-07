import { NextResponse } from "next/server";
import type { Prisma, EmailTemplateStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";
import { ensureEmailTemplatesSeeded } from "@/lib/email-sync";

const VALID_STATUSES: EmailTemplateStatus[] = ["DRAFT", "PUBLISHED", "INACTIVE", "BLOCKED"];

export async function GET(request: Request) {
  try {
    await requireSuperAdmin();
    await ensureEmailTemplatesSeeded();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const category = searchParams.get("category")?.trim();
    const status = searchParams.get("status")?.trim();
    const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || "25") || 25));

    const where: Prisma.EmailTemplateWhereInput = {};
    if (category && category !== "ALL") where.category = category;
    if (status && VALID_STATUSES.includes(status as EmailTemplateStatus)) {
      where.status = status as EmailTemplateStatus;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { key: { contains: search, mode: "insensitive" } },
        { subject: { contains: search, mode: "insensitive" } },
        { triggerEvent: { contains: search, mode: "insensitive" } },
      ];
    }

    const [templates, totalCount, publishedCount, inactiveCount, blockedCount] = await Promise.all([
      prisma.emailTemplate.findMany({
        where,
        orderBy: [{ category: "asc" }, { name: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          key: true,
          name: true,
          category: true,
          triggerEvent: true,
          description: true,
          status: true,
          activeVersion: true,
          subject: true,
          isSecurityCritical: true,
          updatedBy: true,
          updatedAt: true,
        },
      }),
      prisma.emailTemplate.count({ where }),
      prisma.emailTemplate.count({ where: { status: "PUBLISHED" } }),
      prisma.emailTemplate.count({ where: { status: { in: ["INACTIVE", "DRAFT"] } } }),
      prisma.emailTemplate.count({ where: { status: "BLOCKED" } }),
    ]);

    return NextResponse.json({
      templates,
      summary: { publishedCount, inactiveCount, blockedCount },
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
