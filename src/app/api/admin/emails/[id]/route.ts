import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";
import { retryFailedEmailLog } from "@/lib/email";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    const { id } = await params;

    const log = await prisma.emailLog.findUnique({
      where: { id },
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
        timelineJson: true,
        canRetry: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!log) throw new ApiError(404, "Email log not found", "NOT_FOUND");

    return NextResponse.json({ log });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminUser = await requireSuperAdmin();
    const { id } = await params;

    const result = await retryFailedEmailLog(id);

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "EMAIL_LOG_MANUAL_RETRY",
      entityType: "EmailLog",
      entityId: id,
      outcome: result.sent ? "SUCCESS" : "FAILURE",
      afterJson: { sent: result.sent, error: result.error ?? null },
    });

    if (!result.sent) {
      throw new ApiError(400, result.error || "Email retry failed", "EMAIL_RETRY_FAILED");
    }

    return NextResponse.json({
      success: true,
      message: "Email re-dispatched and accepted by provider.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
