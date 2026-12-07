import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";
import { checkRateLimitDistributed } from "@/lib/rate-limit";
import { ensureEmailTemplatesSeeded } from "@/lib/email-sync";
import { EMAIL_TEMPLATE_MAP } from "@/lib/email-catalog";
import { sendTemplatedEmail } from "@/lib/email";

const testSendSchema = z.object({
  recipientEmail: z.string().trim().email("Enter a valid recipient email address").max(160),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const adminUser = await requireSuperAdmin();
    await ensureEmailTemplatesSeeded();
    const { key } = await params;

    const rateLimit = await checkRateLimitDistributed(
      `admin:email-test:${adminUser.id}`,
      10,
      15 * 60 * 1000
    );
    if (!rateLimit.allowed) {
      throw new ApiError(
        429,
        "Test email limit reached (10 per 15 minutes). Please wait before sending more test emails.",
        "RATE_LIMITED"
      );
    }

    const template = await prisma.emailTemplate.findUnique({ where: { key } });
    if (!template) throw new ApiError(404, "Email template not found", "NOT_FOUND");

    const { recipientEmail } = testSendSchema.parse(await request.json());
    const sampleData = EMAIL_TEMPLATE_MAP.get(key)?.sampleData ?? {};

    const result = await sendTemplatedEmail({
      templateKey: key,
      to: recipientEmail,
      variables: sampleData,
      isTest: true,
      allowRetry: false,
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "EMAIL_TEMPLATE_TEST_SENT",
      entityType: "EmailTemplate",
      entityId: template.id,
      outcome: result.sent ? "SUCCESS" : "FAILURE",
      afterJson: {
        templateKey: key,
        providerMessageId: result.providerMessageId ?? null,
        error: result.error ?? null,
      },
    });

    if (!result.sent) {
      throw new ApiError(502, result.error || "Test email dispatch failed", "EMAIL_DISPATCH_FAILED");
    }

    return NextResponse.json({
      success: true,
      providerMessageId: result.providerMessageId ?? null,
      logId: result.logId ?? null,
      message: "Test email accepted by provider (marked with [TEST] prefix).",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
