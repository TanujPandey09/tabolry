import { Resend } from "resend";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createAdminNotification, maskEmailForLog } from "@/lib/admin-audit";
import { BILLING_CONFIG } from "@/lib/billing-config";
import { PASSWORD_RESET_EXPIRY_MINUTES } from "@/lib/password-reset";
import { EMAIL_VERIFICATION_EXPIRY_HOURS } from "@/lib/email-verification";
import { EMAIL_TEMPLATE_MAP } from "@/lib/email-catalog";
import { renderControlledTemplate } from "@/lib/email-renderer";
import {
  renderBrandEmailHtml,
  getBaseUrl,
  getDefaultSupportEmail,
} from "@/lib/email-layout";

export { renderBrandEmailHtml };

const DEFAULT_FROM = "Tablory <noreply@mail.tablory.online>";

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;
  return new Resend(apiKey);
}

async function getCommunicationRuntimeConfig(): Promise<{
  from: string;
  replyTo: string;
  supportEmail: string;
}> {
  const envFrom = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM;
  const envSupport = getDefaultSupportEmail();

  try {
    const rows = await prisma.platformSetting.findMany({
      where: {
        key: {
          in: ["comm_sender_name", "comm_reply_to", "support_email"],
        },
      },
    });
    const map = new Map(rows.map((r) => [r.key, r.valueJson]));
    const senderName =
      typeof map.get("comm_sender_name") === "string"
        ? String(map.get("comm_sender_name")).trim()
        : "";
    const replyTo =
      typeof map.get("comm_reply_to") === "string" && String(map.get("comm_reply_to")).trim()
        ? String(map.get("comm_reply_to")).trim()
        : envSupport;
    const supportEmail =
      typeof map.get("support_email") === "string" && String(map.get("support_email")).trim()
        ? String(map.get("support_email")).trim()
        : envSupport;

    let from = envFrom;
    if (senderName) {
      const emailMatch = envFrom.match(/<([^>]+)>/);
      const emailAddr = emailMatch ? emailMatch[1] : envFrom;
      from = `${senderName.replace(/[\r\n<>]/g, "")} <${emailAddr}>`;
    }

    return { from, replyTo, supportEmail };
  } catch {
    return { from: envFrom, replyTo: envSupport, supportEmail: envSupport };
  }
}

export interface EmailTimelineEntry {
  event: string;
  status: string;
  at: string;
  detail?: string;
}

const PERMANENT_FAILURE_CATEGORIES = new Set([
  "BOUNCED",
  "COMPLAINED",
  "INVALID_RECIPIENT",
  "VALIDATION_ERROR",
]);

async function maybeNotifyEmailFailure(
  templateKey: string,
  errorCategory: string,
  logId: string | null
) {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recentFailures = await prisma.emailLog
    .count({
      where: {
        status: { in: ["FAILED", "BOUNCED"] },
        createdAt: { gte: oneHourAgo },
      },
    })
    .catch(() => 1);

  const isRepeated = recentFailures >= 3;
  const hourBucket = new Date().toISOString().slice(0, 13);

  await createAdminNotification({
    type: isRepeated ? "EMAIL_REPEATED_FAILURES" : "EMAIL_DELIVERY_FAILED",
    severity: isRepeated ? "CRITICAL" : "WARNING",
    title: isRepeated
      ? `Repeated email failures (${recentFailures} in last hour)`
      : `Email dispatch failed: ${templateKey}`,
    message: `Error category: ${errorCategory}. Inspect Email Logs for details.`,
    href: logId ? `/admin/emails?log=${encodeURIComponent(logId)}` : "/admin/emails",
    dedupeKey: isRepeated
      ? `email-repeated-fail:${hourBucket}`
      : `email-fail:${templateKey}:${hourBucket}`,
  });
}

async function dispatchEmail({
  to,
  subject,
  html,
  text,
  idempotencyKey,
  templateKey,
  restaurantId,
  replyToOverride,
  allowRetry = false,
  retryPayload,
  existingLogId,
  attemptNumber = 1,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey?: string;
  templateKey: string;
  restaurantId?: string | null;
  replyToOverride?: string;
  allowRetry?: boolean;
  retryPayload?: Prisma.InputJsonValue | null;
  existingLogId?: string;
  attemptNumber?: number;
}): Promise<{ sent: boolean; providerMessageId?: string; logId?: string; error?: string }> {
  const resend = getResendClient();
  const masked = maskEmailForLog(to);
  const nowIso = new Date().toISOString();
  const runtime = await getCommunicationRuntimeConfig();

  const recordLog = async (params: {
    status: string;
    providerMessageId?: string | null;
    errorCategory?: string | null;
    canRetry: boolean;
    eventDetail?: string;
  }): Promise<string | undefined> => {
    const newEntry: EmailTimelineEntry = {
      event: params.status === "ACCEPTED" ? "provider.accepted" : "dispatch.failed",
      status: params.status,
      at: nowIso,
      detail: params.eventDetail,
    };

    try {
      if (existingLogId) {
        const prev = await prisma.emailLog.findUnique({
          where: { id: existingLogId },
          select: { timelineJson: true },
        });
        const prevTimeline = Array.isArray(prev?.timelineJson)
          ? (prev.timelineJson as unknown as EmailTimelineEntry[])
          : [];
        const updated = await prisma.emailLog.update({
          where: { id: existingLogId },
          data: {
            status: params.status,
            providerMessageId: params.providerMessageId ?? undefined,
            errorCategory: params.errorCategory ?? null,
            attemptCount: attemptNumber,
            lastEventAt: new Date(),
            canRetry: params.canRetry,
            timelineJson: [...prevTimeline, newEntry] as unknown as Prisma.InputJsonValue,
          },
          select: { id: true },
        });
        return updated.id;
      }

      const created = await prisma.emailLog.create({
        data: {
          templateKey,
          recipientMasked: masked,
          subject,
          status: params.status,
          providerMessageId: params.providerMessageId ?? null,
          errorCategory: params.errorCategory ?? null,
          restaurantId: restaurantId ?? null,
          attemptCount: attemptNumber,
          lastEventAt: new Date(),
          canRetry: params.canRetry,
          retryPayload: params.canRetry && retryPayload ? retryPayload : undefined,
          timelineJson: [
            { event: "queued", status: "QUEUED", at: nowIso },
            newEntry,
          ] as unknown as Prisma.InputJsonValue,
        },
        select: { id: true },
      });
      return created.id;
    } catch {
      return undefined;
    }
  };

  if (!resend) {
    const logId = await recordLog({
      status: "FAILED",
      errorCategory: "PROVIDER_UNCONFIGURED",
      canRetry: allowRetry,
      eventDetail: "RESEND_API_KEY is not configured.",
    });
    await maybeNotifyEmailFailure(templateKey, "PROVIDER_UNCONFIGURED", logId ?? null);
    return { sent: false, logId, error: "RESEND_API_KEY not configured" };
  }

  try {
    const { data, error } = await resend.emails.send(
      {
        from: runtime.from,
        replyTo: replyToOverride || runtime.replyTo,
        to,
        subject,
        html,
        text,
      },
      idempotencyKey ? { idempotencyKey } : undefined
    );

    if (error) {
      const category = (error.name || "PROVIDER_REJECTED").toUpperCase();
      console.error(`Resend ${templateKey} error:`, error.message);
      const canRetry = allowRetry && !PERMANENT_FAILURE_CATEGORIES.has(category);
      const logId = await recordLog({
        status: "FAILED",
        errorCategory: category,
        canRetry,
        eventDetail: error.message.slice(0, 240),
      });
      await maybeNotifyEmailFailure(templateKey, category, logId ?? null);
      return { sent: false, logId, error: error.message };
    }

    const logId = await recordLog({
      status: "ACCEPTED",
      providerMessageId: data?.id ?? null,
      canRetry: false,
      eventDetail: data?.id ? `Provider accepted (${data.id})` : "Provider accepted",
    });

    return { sent: true, providerMessageId: data?.id ?? undefined, logId };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown email error";
    console.error(`Resend ${templateKey} exception:`, message);
    const logId = await recordLog({
      status: "FAILED",
      errorCategory: "NETWORK_OR_RUNTIME_ERROR",
      canRetry: allowRetry,
      eventDetail: message.slice(0, 240),
    });
    await maybeNotifyEmailFailure(templateKey, "NETWORK_OR_RUNTIME_ERROR", logId ?? null);
    return { sent: false, logId, error: message };
  }
}

/**
 * Loads a published template from PostgreSQL (falling back safely to code catalog)
 * and renders + dispatches it through Resend with full EmailLog telemetry.
 */
export async function sendTemplatedEmail({
  templateKey,
  to,
  variables,
  idempotencyKey,
  restaurantId,
  appUrl,
  isTest = false,
  includeFallbackUrl = false,
  allowRetry = false,
  replyToOverride,
}: {
  templateKey: string;
  to: string;
  variables: Record<string, string>;
  idempotencyKey?: string;
  restaurantId?: string | null;
  appUrl?: string;
  isTest?: boolean;
  includeFallbackUrl?: boolean;
  allowRetry?: boolean;
  replyToOverride?: string;
}): Promise<{ sent: boolean; providerMessageId?: string; logId?: string; error?: string }> {
  const catalogDef = EMAIL_TEMPLATE_MAP.get(templateKey);
  const dbTemplate = await prisma.emailTemplate
    .findUnique({ where: { key: templateKey } })
    .catch(() => null);

  if (dbTemplate && !isTest && (dbTemplate.status === "INACTIVE" || dbTemplate.status === "BLOCKED")) {
    return { sent: false, error: `Template ${templateKey} is ${dbTemplate.status}` };
  }

  const content = dbTemplate
    ? {
        subject: dbTemplate.subject,
        preheader: dbTemplate.preheader,
        heading: dbTemplate.heading,
        bodyMarkdown: dbTemplate.bodyMarkdown,
        ctaLabel: dbTemplate.ctaLabel,
        ctaUrlKey: dbTemplate.ctaUrlKey,
        footerNote: dbTemplate.footerNote,
      }
    : catalogDef
      ? {
          subject: catalogDef.subject,
          preheader: catalogDef.preheader,
          heading: catalogDef.heading,
          bodyMarkdown: catalogDef.bodyMarkdown,
          ctaLabel: catalogDef.ctaLabel ?? null,
          ctaUrlKey: catalogDef.ctaUrlKey ?? null,
          footerNote: catalogDef.footerNote ?? null,
        }
      : null;

  if (!content) {
    return { sent: false, error: `Unknown email template: ${templateKey}` };
  }

  const isSecurityCritical = Boolean(dbTemplate?.isSecurityCritical || catalogDef?.isSecurityCritical);
  const runtime = await getCommunicationRuntimeConfig();
  const rendered = renderControlledTemplate(content, variables, {
    appUrl,
    isTest,
    includeFallbackUrl: includeFallbackUrl || isSecurityCritical,
    supportEmail: runtime.supportEmail,
  });

  // Never store retry payloads for security-critical emails (reset/verification tokens) or test emails
  const safeAllowRetry = allowRetry && !isSecurityCritical && !isTest;

  return dispatchEmail({
    to,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    idempotencyKey,
    templateKey: isTest ? `${templateKey}_TEST` : templateKey,
    restaurantId,
    replyToOverride,
    allowRetry: safeAllowRetry,
    retryPayload: safeAllowRetry
      ? ({
          templateKey,
          to,
          variables,
          restaurantId: restaurantId ?? null,
        } as Prisma.InputJsonValue)
      : null,
  });
}

/**
 * Safely retries a previously failed non-security email log.
 */
export async function retryFailedEmailLog(emailLogId: string): Promise<{
  sent: boolean;
  error?: string;
}> {
  const log = await prisma.emailLog.findUnique({ where: { id: emailLogId } });
  if (!log) {
    return { sent: false, error: "Email log not found" };
  }
  if (!log.canRetry || !log.retryPayload || typeof log.retryPayload !== "object") {
    return {
      sent: false,
      error: "This email is not eligible for retry (permanent failure, already delivered, or security-sensitive).",
    };
  }
  if (["ACCEPTED", "DELIVERED", "BOUNCED", "COMPLAINED"].includes(log.status)) {
    return {
      sent: false,
      error: `Cannot retry email with status ${log.status}.`,
    };
  }
  if (log.attemptCount >= 5) {
    return { sent: false, error: "Maximum retry attempts (5) reached." };
  }

  const payload = log.retryPayload as {
    templateKey?: string;
    to?: string;
    variables?: Record<string, string>;
    restaurantId?: string | null;
  };

  if (!payload.templateKey || !payload.to || !payload.variables) {
    return { sent: false, error: "Stored retry metadata is incomplete." };
  }

  const dbTemplate = await prisma.emailTemplate
    .findUnique({ where: { key: payload.templateKey } })
    .catch(() => null);
  const catalogDef = EMAIL_TEMPLATE_MAP.get(payload.templateKey);
  const content = dbTemplate || catalogDef;
  if (!content) {
    return { sent: false, error: `Template ${payload.templateKey} not found.` };
  }

  const runtime = await getCommunicationRuntimeConfig();
  const rendered = renderControlledTemplate(
    {
      subject: content.subject,
      preheader: content.preheader,
      heading: content.heading,
      bodyMarkdown: content.bodyMarkdown,
      ctaLabel: content.ctaLabel ?? null,
      ctaUrlKey: content.ctaUrlKey ?? null,
      footerNote: content.footerNote ?? null,
    },
    payload.variables,
    { supportEmail: runtime.supportEmail }
  );

  const result = await dispatchEmail({
    to: payload.to,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    templateKey: payload.templateKey,
    restaurantId: payload.restaurantId ?? null,
    allowRetry: true,
    retryPayload: log.retryPayload as Prisma.InputJsonValue,
    existingLogId: log.id,
    attemptNumber: log.attemptCount + 1,
  });

  return { sent: result.sent, error: result.error };
}

// ── Backwards-Compatible Transactional Helpers (Preserved Signatures) ───────

// 1. Email Verification
export async function sendEmailVerificationEmail({
  to,
  ownerName,
  verificationUrl,
  appUrl,
}: {
  to: string;
  ownerName: string;
  verificationUrl: string;
  appUrl?: string;
}): Promise<{ sent: boolean; error?: string }> {
  return sendTemplatedEmail({
    templateKey: "AUTH_EMAIL_VERIFICATION",
    to,
    appUrl,
    includeFallbackUrl: true,
    allowRetry: false,
    variables: {
      ownerName: ownerName || "Partner",
      email: to,
      trialDays: String(BILLING_CONFIG.trialDays),
      expiryHours: String(EMAIL_VERIFICATION_EXPIRY_HOURS),
      verificationUrl,
    },
  });
}

// 2. Welcome & Onboarding Quick-Start (Idempotent per userId)
export async function sendWelcomeEmail({
  to,
  ownerName,
  userId,
  appUrl,
}: {
  to: string;
  ownerName: string;
  userId?: string;
  appUrl?: string;
}): Promise<{ sent: boolean; error?: string }> {
  const baseUrl = getBaseUrl(appUrl);
  return sendTemplatedEmail({
    templateKey: "ONBOARDING_WELCOME",
    to,
    appUrl,
    allowRetry: true,
    idempotencyKey: userId ? `welcome:${userId}` : undefined,
    variables: {
      ownerName: ownerName || "Partner",
      trialDays: String(BILLING_CONFIG.trialDays),
      onboardingUrl: `${baseUrl}/onboarding`,
    },
  });
}

// 3. Password Reset Request
export async function sendPasswordResetEmail({
  to,
  ownerName,
  resetUrl,
  appUrl,
}: {
  to: string;
  ownerName: string;
  resetUrl: string;
  appUrl?: string;
}): Promise<{ sent: boolean; error?: string }> {
  return sendTemplatedEmail({
    templateKey: "AUTH_PASSWORD_RESET",
    to,
    appUrl,
    includeFallbackUrl: true,
    allowRetry: false,
    variables: {
      ownerName: ownerName || "Partner",
      expiryMinutes: String(PASSWORD_RESET_EXPIRY_MINUTES),
      resetUrl,
    },
  });
}

// 4. Password Changed Security Confirmation
export async function sendPasswordChangedEmail({
  to,
  ownerName,
  changedAt = new Date(),
  appUrl,
}: {
  to: string;
  ownerName: string;
  changedAt?: Date;
  appUrl?: string;
}): Promise<{ sent: boolean; error?: string }> {
  const baseUrl = getBaseUrl(appUrl);
  const formattedTime = changedAt.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
  return sendTemplatedEmail({
    templateKey: "AUTH_PASSWORD_CHANGED",
    to,
    appUrl,
    allowRetry: false,
    variables: {
      ownerName: ownerName || "Partner",
      changedAt: formattedTime,
      settingsUrl: `${baseUrl}/dashboard/settings`,
    },
  });
}

// 5. Purchase / Subscription & Pay-Per-Use Payment Receipt (Idempotent per paymentReference)
export async function sendPurchaseReceiptEmail({
  to,
  ownerName,
  restaurantName,
  planLabel,
  amountInr,
  paymentReference,
  billingSummary,
  paidAt = new Date(),
  restaurantId,
  appUrl,
}: {
  to: string;
  ownerName: string;
  restaurantName: string;
  planLabel: string;
  amountInr: number;
  paymentReference: string;
  billingSummary: string;
  paidAt?: Date;
  restaurantId?: string;
  appUrl?: string;
}): Promise<{ sent: boolean; error?: string }> {
  const baseUrl = getBaseUrl(appUrl);
  const formattedAmount = `₹${amountInr.toLocaleString("en-IN", {
    minimumFractionDigits: amountInr % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
  const formattedDate = paidAt.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });

  return sendTemplatedEmail({
    templateKey: "PAYMENT_RECEIPT",
    to,
    restaurantId,
    appUrl,
    allowRetry: true,
    idempotencyKey: `purchase-receipt:${paymentReference}`,
    variables: {
      ownerName: ownerName || "Partner",
      restaurantName: restaurantName || "Your Restaurant",
      planLabel,
      billingSummary,
      paymentReference: paymentReference.slice(0, 48),
      paidAt: formattedDate,
      amountFormatted: formattedAmount,
      billingUrl: `${baseUrl}/dashboard/billing`,
    },
  });
}

// 6. Contact Form Acknowledgement (to customer)
export async function sendContactAcknowledgementEmail({
  to,
  name,
  referenceId,
  category,
  appUrl,
}: {
  to: string;
  name: string;
  referenceId: string;
  category: string;
  appUrl?: string;
}): Promise<{ sent: boolean; error?: string }> {
  return sendTemplatedEmail({
    templateKey: "CONTACT_ACKNOWLEDGEMENT",
    to,
    appUrl,
    allowRetry: true,
    idempotencyKey: `contact-ack:${referenceId}`,
    variables: {
      name,
      referenceId,
      category,
    },
  });
}

// 7. Support Notification (to authorized Tablory support inbox)
export async function sendSupportNotificationEmail({
  referenceId,
  name,
  email,
  businessName,
  category,
  phone,
  message,
  appUrl,
}: {
  referenceId: string;
  name: string;
  email: string;
  businessName?: string;
  category: string;
  phone?: string;
  message: string;
  appUrl?: string;
}): Promise<{ sent: boolean; error?: string }> {
  const runtime = await getCommunicationRuntimeConfig();
  return sendTemplatedEmail({
    templateKey: "SUPPORT_INTERNAL_NOTIFICATION",
    to: runtime.supportEmail,
    appUrl,
    allowRetry: true,
    replyToOverride: email,
    idempotencyKey: `contact-support:${referenceId}`,
    variables: {
      referenceId,
      name,
      email,
      businessName: businessName || "—",
      category,
      phone: phone || "—",
      message,
    },
  });
}

// 8. Outgoing Support Reply (from Super Admin Support Inbox)
export async function sendSupportReplyEmail({
  to,
  name,
  referenceId,
  category,
  replyBody,
  agentName,
  appUrl,
}: {
  to: string;
  name: string;
  referenceId: string;
  category: string;
  replyBody: string;
  agentName: string;
  appUrl?: string;
}): Promise<{ sent: boolean; providerMessageId?: string; logId?: string; error?: string }> {
  return sendTemplatedEmail({
    templateKey: "SUPPORT_RESPONSE",
    to,
    appUrl,
    allowRetry: true,
    variables: {
      name,
      referenceId,
      category,
      replyBody,
      agentName,
    },
  });
}
