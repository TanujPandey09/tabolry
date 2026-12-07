import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";

function csvCell(value: unknown): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  try {
    const adminUser = await requireSuperAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status")?.trim();
    const templateKey = searchParams.get("templateKey")?.trim();
    const search = searchParams.get("search")?.trim();

    const where: Prisma.EmailLogWhereInput = {};
    if (status && status !== "ALL") where.status = status;
    if (templateKey && templateKey !== "ALL") where.templateKey = templateKey;
    if (search) {
      where.OR = [
        { templateKey: { contains: search, mode: "insensitive" } },
        { recipientMasked: { contains: search, mode: "insensitive" } },
        { subject: { contains: search, mode: "insensitive" } },
      ];
    }

    const rows = await prisma.emailLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 2000,
      select: {
        id: true,
        templateKey: true,
        recipientMasked: true,
        subject: true,
        status: true,
        attemptCount: true,
        providerMessageId: true,
        errorCategory: true,
        createdAt: true,
        lastEventAt: true,
      },
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "EMAIL_LOGS_EXPORTED",
      entityType: "EmailLog",
      entityId: "csv_export",
      afterJson: { rowCount: rows.length },
    });

    const header = [
      "ID",
      "Template",
      "Recipient (Masked)",
      "Subject",
      "Status",
      "Attempts",
      "Provider Message ID",
      "Error Category",
      "Created At",
      "Last Event At",
    ].join(",");

    const lines = rows.map((r) =>
      [
        csvCell(r.id),
        csvCell(r.templateKey),
        csvCell(r.recipientMasked),
        csvCell(r.subject),
        csvCell(r.status),
        csvCell(r.attemptCount),
        csvCell(r.providerMessageId ?? ""),
        csvCell(r.errorCategory ?? ""),
        csvCell(r.createdAt.toISOString()),
        csvCell(r.lastEventAt ? r.lastEventAt.toISOString() : ""),
      ].join(",")
    );

    const csv = [header, ...lines].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="tablory-email-logs-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
