import crypto from "node:crypto";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createAdminNotification } from "@/lib/admin-audit";
import type { EmailTimelineEntry } from "@/lib/email";

export const dynamic = "force-dynamic";

const STATUS_PRIORITY: Record<string, number> = {
  QUEUED: 1,
  ACCEPTED: 2,
  DELAYED: 3,
  DELIVERED: 4,
  BOUNCED: 5,
  COMPLAINED: 6,
  FAILED: 5,
};

function mapResendEventToStatus(eventType: string): string | null {
  switch (eventType) {
    case "email.sent":
      return "ACCEPTED";
    case "email.delivered":
      return "DELIVERED";
    case "email.delivery_delayed":
      return "DELAYED";
    case "email.bounced":
    case "email.suppressed":
      return "BOUNCED";
    case "email.failed":
      return "FAILED";
    case "email.complained":
      return "COMPLAINED";
    default:
      return null;
  }
}

/**
 * Verifies Resend (Svix) webhook HMAC-SHA256 signature.
 * Header format: svix-id, svix-timestamp, svix-signature ("v1,<base64> ...")
 */
function verifyResendSignature(
  rawBody: string,
  svixId: string | null,
  svixTimestamp: string | null,
  svixSignature: string | null,
  secret: string
): boolean {
  if (!svixId || !svixTimestamp || !svixSignature) return false;

  const tsNum = Number(svixTimestamp);
  if (!Number.isFinite(tsNum)) return false;
  // Reject replay attacks outside ±5 minute window
  if (Math.abs(Math.floor(Date.now() / 1000) - tsNum) > 300) return false;

  const cleanSecret = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const keyBytes = Buffer.from(cleanSecret, "base64");
  const signedPayload = `${svixId}.${svixTimestamp}.${rawBody}`;
  const expected = crypto
    .createHmac("sha256", keyBytes)
    .update(signedPayload)
    .digest("base64");

  const candidates = svixSignature
    .split(" ")
    .map((part) => part.split(",")[1])
    .filter((v): v is string => Boolean(v));

  for (const sig of candidates) {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }
  return false;
}

export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { error: "RESEND_WEBHOOK_SECRET is not configured on this server." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const svixId = request.headers.get("svix-id");
  const svixTimestamp = request.headers.get("svix-timestamp");
  const svixSignature = request.headers.get("svix-signature");

  if (!verifyResendSignature(rawBody, svixId, svixTimestamp, svixSignature, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: {
    type?: string;
    created_at?: string;
    data?: {
      email_id?: string;
      bounce?: { message?: string };
    };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const eventType = payload.type || "unknown";
  const eventId = svixId || crypto.createHash("sha256").update(rawBody).digest("hex").slice(0, 32);
  const providerMessageId = payload.data?.email_id;

  // Idempotent webhook deduplication via WebhookEvent
  const existingEvent = await prisma.webhookEvent.findUnique({
    where: {
      provider_eventId: {
        provider: "resend",
        eventId,
      },
    },
    select: { id: true },
  });
  if (existingEvent) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  await prisma.webhookEvent.create({
    data: {
      provider: "resend",
      eventId,
      eventType,
      payload: payload as unknown as Prisma.InputJsonValue,
      status: "PROCESSED",
      processedAt: new Date(),
    },
  });

  const mappedStatus = mapResendEventToStatus(eventType);
  if (!providerMessageId || !mappedStatus) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const emailLog = await prisma.emailLog.findFirst({
    where: { providerMessageId },
    orderBy: { createdAt: "desc" },
  });
  if (!emailLog) {
    return NextResponse.json({ received: true, matched: false });
  }

  const prevTimeline = Array.isArray(emailLog.timelineJson)
    ? (emailLog.timelineJson as unknown as EmailTimelineEntry[])
    : [];
  const nextEntry: EmailTimelineEntry = {
    event: eventType,
    status: mappedStatus,
    at: payload.created_at || new Date().toISOString(),
    detail: payload.data?.bounce?.message?.slice(0, 200),
  };

  // Out-of-order protection: only advance primary status if priority is >= current status
  const currentPriority = STATUS_PRIORITY[emailLog.status] ?? 0;
  const incomingPriority = STATUS_PRIORITY[mappedStatus] ?? 0;
  const nextStatus = incomingPriority >= currentPriority ? mappedStatus : emailLog.status;

  await prisma.emailLog.update({
    where: { id: emailLog.id },
    data: {
      status: nextStatus,
      lastEventAt: new Date(),
      canRetry: mappedStatus === "BOUNCED" || mappedStatus === "COMPLAINED" ? false : emailLog.canRetry,
      errorCategory:
        mappedStatus === "BOUNCED"
          ? "BOUNCED"
          : mappedStatus === "COMPLAINED"
            ? "COMPLAINED"
            : emailLog.errorCategory,
      timelineJson: [...prevTimeline, nextEntry] as unknown as Prisma.InputJsonValue,
    },
  });

  if (mappedStatus === "BOUNCED" || mappedStatus === "COMPLAINED") {
    await createAdminNotification({
      type: `EMAIL_${mappedStatus}`,
      severity: mappedStatus === "COMPLAINED" ? "CRITICAL" : "WARNING",
      title: `Email ${mappedStatus.toLowerCase()}: ${emailLog.templateKey}`,
      message: `Recipient ${emailLog.recipientMasked} reported ${mappedStatus.toLowerCase()}.`,
      href: `/admin/emails?log=${encodeURIComponent(emailLog.id)}`,
      dedupeKey: `resend-${mappedStatus}:${emailLog.id}`,
    });
  }

  return NextResponse.json({ received: true, matched: true, status: nextStatus });
}
