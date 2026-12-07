import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export interface AuditLogInput {
  actorId: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  restaurantId?: string | null;
  reason?: string | null;
  beforeJson?: Prisma.InputJsonValue | null;
  afterJson?: Prisma.InputJsonValue | null;
  outcome?: "SUCCESS" | "FAILURE";
  correlationId?: string;
}

/**
 * Append-only Super Admin audit logger.
 * Writes to PostgreSQL AdminAuditLog and structured stdout; never throws to callers.
 */
export async function recordAdminAudit(input: AuditLogInput): Promise<void> {
  const correlationId = input.correlationId || crypto.randomUUID().slice(0, 12);
  try {
    await prisma.adminAuditLog.create({
      data: {
        actorId: input.actorId,
        actorEmail: input.actorEmail,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        restaurantId: input.restaurantId ?? null,
        reason: input.reason ?? null,
        beforeJson: input.beforeJson ?? undefined,
        afterJson: input.afterJson ?? undefined,
        outcome: input.outcome ?? "SUCCESS",
        correlationId,
      },
    });
  } catch (err) {
    console.error("Failed to persist AdminAuditLog:", err instanceof Error ? err.message : err);
  }
}

export async function createAdminNotification(input: {
  type: string;
  severity?: "INFO" | "WARNING" | "CRITICAL";
  title: string;
  message: string;
  href?: string | null;
  dedupeKey?: string | null;
}): Promise<void> {
  try {
    if (input.dedupeKey) {
      await prisma.adminNotification.upsert({
        where: { dedupeKey: input.dedupeKey },
        update: {},
        create: {
          type: input.type,
          severity: input.severity ?? "INFO",
          title: input.title,
          message: input.message,
          href: input.href ?? null,
          dedupeKey: input.dedupeKey,
        },
      });
    } else {
      await prisma.adminNotification.create({
        data: {
          type: input.type,
          severity: input.severity ?? "INFO",
          title: input.title,
          message: input.message,
          href: input.href ?? null,
        },
      });
    }
  } catch (err) {
    console.error("Failed to persist AdminNotification:", err instanceof Error ? err.message : err);
  }
}

/**
 * Masks email address for privacy-safe EmailLog storage (e.g. "ra***@gmail.com").
 */
export function maskEmailForLog(email: string): string {
  const parts = email.trim().toLowerCase().split("@");
  if (parts.length !== 2) return "***";
  const [local, domain] = parts;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}
