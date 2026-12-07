import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";
import type { Prisma } from "@prisma/client";

const flagUpsertSchema = z.object({
  kind: z.literal("FEATURE_FLAG"),
  key: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.-]+$/, "Use lowercase letters, numbers, underscores, or dots")
    .min(2)
    .max(64),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional().nullable(),
  enabledGlobally: z.boolean(),
});

const announcementSchema = z.object({
  kind: z.literal("ANNOUNCEMENT"),
  id: z.string().optional(),
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().min(5).max(1500),
  severity: z.enum(["INFO", "WARNING", "CRITICAL"]).default("INFO"),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "EXPIRED", "ARCHIVED"]).default("DRAFT"),
  audience: z.enum(["ALL_RESTAURANTS", "TRIAL_ONLY", "PAYING_ONLY"]).default("ALL_RESTAURANTS"),
});

const settingSchema = z.object({
  kind: z.literal("SETTING"),
  key: z.enum([
    "support_email",
    "support_hours",
    "maintenance_mode",
    "maintenance_message",
    "default_timezone",
  ]),
  value: z.union([z.string().max(400), z.boolean()]),
});

const mutationSchema = z.discriminatedUnion("kind", [
  flagUpsertSchema,
  announcementSchema,
  settingSchema,
]);

export async function GET() {
  try {
    await requireSuperAdmin();
    const [featureFlags, announcements, settings] = await Promise.all([
      prisma.featureFlag.findMany({ orderBy: { key: "asc" } }),
      prisma.platformAnnouncement.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
      prisma.platformSetting.findMany({ orderBy: { key: "asc" } }),
    ]);
    return NextResponse.json({ featureFlags, announcements, settings });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const adminUser = await requireSuperAdmin();
    const payload = mutationSchema.parse(await request.json());

    if (payload.kind === "FEATURE_FLAG") {
      const flag = await prisma.featureFlag.upsert({
        where: { key: payload.key },
        update: {
          name: payload.name,
          description: payload.description || null,
          enabledGlobally: payload.enabledGlobally,
          updatedBy: adminUser.email,
        },
        create: {
          key: payload.key,
          name: payload.name,
          description: payload.description || null,
          enabledGlobally: payload.enabledGlobally,
          updatedBy: adminUser.email,
        },
      });
      await recordAdminAudit({
        actorId: adminUser.id,
        actorEmail: adminUser.email,
        action: "FEATURE_FLAG_UPDATED",
        entityType: "FeatureFlag",
        entityId: flag.id,
        afterJson: { key: flag.key, enabledGlobally: flag.enabledGlobally },
      });
      return NextResponse.json({ flag });
    }

    if (payload.kind === "ANNOUNCEMENT") {
      const announcement = payload.id
        ? await prisma.platformAnnouncement.update({
            where: { id: payload.id },
            data: {
              title: payload.title,
              body: payload.body,
              severity: payload.severity,
              status: payload.status,
              audience: payload.audience,
            },
          })
        : await prisma.platformAnnouncement.create({
            data: {
              title: payload.title,
              body: payload.body,
              severity: payload.severity,
              status: payload.status,
              audience: payload.audience,
              createdBy: adminUser.email,
            },
          });
      await recordAdminAudit({
        actorId: adminUser.id,
        actorEmail: adminUser.email,
        action: "ANNOUNCEMENT_SAVED",
        entityType: "PlatformAnnouncement",
        entityId: announcement.id,
        afterJson: { title: announcement.title, status: announcement.status },
      });
      return NextResponse.json({ announcement });
    }

    const setting = await prisma.platformSetting.upsert({
      where: { key: payload.key },
      update: {
        valueJson: payload.value as Prisma.InputJsonValue,
        updatedBy: adminUser.email,
      },
      create: {
        key: payload.key,
        valueJson: payload.value as Prisma.InputJsonValue,
        updatedBy: adminUser.email,
      },
    });
    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "PLATFORM_SETTING_UPDATED",
      entityType: "PlatformSetting",
      entityId: setting.id,
      afterJson: { key: setting.key, value: payload.value },
    });
    return NextResponse.json({ setting });
  } catch (error) {
    return handleApiError(error);
  }
}
