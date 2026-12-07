import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";
import type { Prisma, SupportTicketStatus } from "@prisma/client";

const VALID_STATUSES: SupportTicketStatus[] = [
  "NEW",
  "OPEN",
  "IN_PROGRESS",
  "AWAITING_CUSTOMER",
  "RESOLVED",
  "SPAM",
];

export async function GET(request: Request) {
  try {
    await requireSuperAdmin();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status")?.trim();
    const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || "25") || 25));

    const where: Prisma.SupportTicketWhereInput = {};
    if (status && VALID_STATUSES.includes(status as SupportTicketStatus)) {
      where.status = status as SupportTicketStatus;
    }
    if (search) {
      where.OR = [
        { referenceId: { contains: search, mode: "insensitive" } },
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { businessName: { contains: search, mode: "insensitive" } },
        { message: { contains: search, mode: "insensitive" } },
      ];
    }

    const [tickets, totalCount, openCount] = await Promise.all([
      prisma.supportTicket.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.supportTicket.count({ where }),
      prisma.supportTicket.count({
        where: { status: { in: ["NEW", "OPEN", "IN_PROGRESS"] } },
      }),
    ]);

    return NextResponse.json({
      tickets,
      openCount,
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
