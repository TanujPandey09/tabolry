import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";
import { getDefaultSupportEmail } from "@/lib/email-layout";

const updateSettingsSchema = z.object({
  senderDisplayName: z.string().trim().min(2).max(80),
  replyToEmail: z.string().trim().email().max(160),
  supportEmail: z.string().trim().email().max(160),
  alertRecipients: z.string().trim().max(400).optional().default(""),
  automationsEnabled: z.boolean(),
});

const SETTING_KEYS = [
  "comm_sender_name",
  "comm_reply_to",
  "support_email",
  "comm_alert_recipients",
  "comm_automations_enabled",
] as const;

function extractDomainFromSender(sender: string): string | null {
  const match = sender.match(/@([a-zA-Z0-9.-]+)/);
  return match ? match[1].toLowerCase() : null;
}

export async function GET() {
  try {
    await requireSuperAdmin();

    const rows = await prisma.platformSetting.findMany({
      where: { key: { in: [...SETTING_KEYS] } },
    });
    const map = new Map(rows.map((r) => [r.key, r.valueJson]));

    const envFrom = process.env.RESEND_FROM_EMAIL?.trim() || "Tablory <noreply@mail.tablory.online>";
    const envSupport = getDefaultSupportEmail();
    const resendConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
    const webhookConfigured = Boolean(process.env.RESEND_WEBHOOK_SECRET?.trim());
    const cronConfigured = Boolean(process.env.CRON_SECRET?.trim());
    const sendingDomain = extractDomainFromSender(envFrom);

    return NextResponse.json({
      settings: {
        senderDisplayName:
          typeof map.get("comm_sender_name") === "string"
            ? String(map.get("comm_sender_name"))
            : "Tablory",
        configuredSenderAddress: envFrom,
        replyToEmail:
          typeof map.get("comm_reply_to") === "string"
            ? String(map.get("comm_reply_to"))
            : envSupport,
        supportEmail:
          typeof map.get("support_email") === "string"
            ? String(map.get("support_email"))
            : envSupport,
        alertRecipients:
          typeof map.get("comm_alert_recipients") === "string"
            ? String(map.get("comm_alert_recipients"))
            : envSupport,
        automationsEnabled:
          typeof map.get("comm_automations_enabled") === "boolean"
            ? Boolean(map.get("comm_automations_enabled"))
            : true,
      },
      providerStatus: {
        provider: "Resend",
        apiKeyConfigured: resendConfigured,
        webhookSecretConfigured: webhookConfigured,
        cronSecretConfigured: cronConfigured,
        webhookEndpoint: "/api/webhooks/resend",
        sendingDomain: sendingDomain || "Not Configured",
        // Honest DNS verification state — never fabricated without live DNS/Resend Domains API check
        spfStatus: resendConfigured ? "Unknown (verify in Resend Dashboard)" : "Not Configured",
        dkimStatus: resendConfigured ? "Unknown (verify in Resend Dashboard)" : "Not Configured",
        dmarcStatus: resendConfigured ? "Unknown (verify in Resend Dashboard)" : "Not Configured",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const adminUser = await requireSuperAdmin();
    const data = updateSettingsSchema.parse(await request.json());

    const updates: Array<{ key: string; value: Prisma.InputJsonValue }> = [
      { key: "comm_sender_name", value: data.senderDisplayName },
      { key: "comm_reply_to", value: data.replyToEmail },
      { key: "support_email", value: data.supportEmail },
      { key: "comm_alert_recipients", value: data.alertRecipients },
      { key: "comm_automations_enabled", value: data.automationsEnabled },
    ];

    await Promise.all(
      updates.map((u) =>
        prisma.platformSetting.upsert({
          where: { key: u.key },
          update: { valueJson: u.value, updatedBy: adminUser.email },
          create: { key: u.key, valueJson: u.value, updatedBy: adminUser.email },
        })
      )
    );

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "COMMUNICATION_SETTINGS_UPDATED",
      entityType: "PlatformSetting",
      entityId: "communication_settings",
      afterJson: data,
    });

    return NextResponse.json({ success: true, settings: data });
  } catch (error) {
    return handleApiError(error);
  }
}
