import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";

const updateTicketSchema = z.object({
  status: z.enum(["NEW", "OPEN", "IN_PROGRESS", "AWAITING_CUSTOMER", "RESOLVED", "SPAM"]).optional(),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional(),
  internalNotes: z.string().max(2000).optional().nullable(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    const { id } = await params;

    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!ticket) throw new ApiError(404, "Support ticket not found", "NOT_FOUND");

    return NextResponse.json({ ticket });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminUser = await requireSuperAdmin();
    const { id } = await params;

    const existing = await prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Support ticket not found", "NOT_FOUND");

    const data = updateTicketSchema.parse(await request.json());

    const updated = await prisma.supportTicket.update({
      where: { id },
      data: {
        ...(data.status !== undefined && {
          status: data.status,
          resolvedAt: data.status === "RESOLVED" ? new Date() : existing.resolvedAt,
        }),
        ...(data.priority !== undefined && { priority: data.priority }),
        ...(data.internalNotes !== undefined && { internalNotes: data.internalNotes }),
      },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
      },
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "SUPPORT_TICKET_UPDATED",
      entityType: "SupportTicket",
      entityId: id,
      beforeJson: { status: existing.status, priority: existing.priority },
      afterJson: { status: updated.status, priority: updated.priority },
    });

    return NextResponse.json({ ticket: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
