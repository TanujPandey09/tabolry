import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";
import { sendSupportReplyEmail } from "@/lib/email";

const replySchema = z.object({
  body: z.string().trim().min(5, "Reply must be at least 5 characters").max(4000),
  nextStatus: z
    .enum(["OPEN", "IN_PROGRESS", "AWAITING_CUSTOMER", "RESOLVED"])
    .optional()
    .default("AWAITING_CUSTOMER"),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminUser = await requireSuperAdmin();
    const { id } = await params;

    const ticket = await prisma.supportTicket.findUnique({ where: { id } });
    if (!ticket) throw new ApiError(404, "Support ticket not found", "NOT_FOUND");

    const { body, nextStatus } = replySchema.parse(await request.json());

    const dispatch = await sendSupportReplyEmail({
      to: ticket.email,
      name: ticket.name,
      referenceId: ticket.referenceId,
      category: ticket.category,
      replyBody: body,
      agentName: adminUser.name || "Tablory Support",
    });

    const savedMessage = await prisma.supportTicketMessage.create({
      data: {
        ticketId: ticket.id,
        direction: "OUTBOUND",
        senderName: adminUser.name || "Tablory Support",
        senderEmail: adminUser.email,
        subject: `Re: ${ticket.referenceId} — ${ticket.category}`,
        body,
        providerMessageId: dispatch.providerMessageId ?? null,
      },
    });

    const updatedTicket = await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: {
        status: nextStatus,
        ...(nextStatus === "RESOLVED" ? { resolvedAt: new Date() } : {}),
      },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
      },
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "SUPPORT_TICKET_REPLIED",
      entityType: "SupportTicket",
      entityId: ticket.id,
      outcome: dispatch.sent ? "SUCCESS" : "FAILURE",
      afterJson: {
        nextStatus,
        providerMessageId: dispatch.providerMessageId ?? null,
        emailError: dispatch.error ?? null,
      },
    });

    return NextResponse.json({
      ticket: updatedTicket,
      message: savedMessage,
      emailDispatched: dispatch.sent,
      emailError: dispatch.error ?? null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
