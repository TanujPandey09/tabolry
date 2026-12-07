import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { createAdminNotification, recordAdminAudit } from "@/lib/admin-audit";
import { ensureEmailTemplatesSeeded } from "@/lib/email-sync";
import { EMAIL_TEMPLATE_MAP } from "@/lib/email-catalog";
import { validateTemplateContent } from "@/lib/email-renderer";

const patchTemplateSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.enum(["SAVE_DRAFT", "PUBLISH"]),
    subject: z.string().trim().min(3).max(200),
    preheader: z.string().trim().max(260),
    heading: z.string().trim().min(3).max(200),
    bodyMarkdown: z.string().trim().min(10).max(8000),
    ctaLabel: z.string().trim().max(80).optional().nullable(),
    ctaUrlKey: z.string().trim().max(80).optional().nullable(),
    footerNote: z.string().trim().max(500).optional().nullable(),
    changeNote: z.string().trim().max(200).optional(),
  }),
  z.object({
    mode: z.literal("SET_STATUS"),
    status: z.enum(["DRAFT", "PUBLISHED", "INACTIVE"]),
  }),
  z.object({
    mode: z.literal("RESTORE_VERSION"),
    version: z.number().int().min(1),
  }),
]);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    await requireSuperAdmin();
    await ensureEmailTemplatesSeeded();
    const { key } = await params;

    const template = await prisma.emailTemplate.findUnique({
      where: { key },
      include: {
        versions: {
          orderBy: { version: "desc" },
          take: 20,
        },
      },
    });
    if (!template) {
      throw new ApiError(404, "Email template not found", "NOT_FOUND");
    }

    const catalogDef = EMAIL_TEMPLATE_MAP.get(key);
    return NextResponse.json({
      template,
      sampleData: catalogDef?.sampleData ?? {},
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const adminUser = await requireSuperAdmin();
    await ensureEmailTemplatesSeeded();
    const { key } = await params;

    const existing = await prisma.emailTemplate.findUnique({
      where: { key },
      include: { versions: { orderBy: { version: "desc" }, take: 1 } },
    });
    if (!existing) {
      throw new ApiError(404, "Email template not found", "NOT_FOUND");
    }

    const payload = patchTemplateSchema.parse(await request.json());

    if (payload.mode === "SET_STATUS") {
      if (existing.status === "BLOCKED" && payload.status === "PUBLISHED") {
        throw new ApiError(
          400,
          "Cannot publish a blocked template whose business trigger is not yet implemented.",
          "TEMPLATE_BLOCKED"
        );
      }
      const updated = await prisma.emailTemplate.update({
        where: { key },
        data: {
          status: payload.status,
          updatedBy: adminUser.email,
        },
      });
      await recordAdminAudit({
        actorId: adminUser.id,
        actorEmail: adminUser.email,
        action: "EMAIL_TEMPLATE_STATUS_UPDATED",
        entityType: "EmailTemplate",
        entityId: updated.id,
        beforeJson: { status: existing.status },
        afterJson: { status: updated.status },
      });
      return NextResponse.json({ template: updated });
    }

    if (payload.mode === "RESTORE_VERSION") {
      const targetVersion = await prisma.emailTemplateVersion.findUnique({
        where: {
          templateId_version: {
            templateId: existing.id,
            version: payload.version,
          },
        },
      });
      if (!targetVersion) {
        throw new ApiError(404, `Version v${payload.version} not found`, "NOT_FOUND");
      }

      const nextVersionNum = (existing.versions[0]?.version ?? existing.activeVersion) + 1;
      const updated = await prisma.emailTemplate.update({
        where: { key },
        data: {
          subject: targetVersion.subject,
          preheader: targetVersion.preheader,
          heading: targetVersion.heading,
          bodyMarkdown: targetVersion.bodyMarkdown,
          ctaLabel: targetVersion.ctaLabel,
          ctaUrlKey: targetVersion.ctaUrlKey,
          footerNote: targetVersion.footerNote,
          activeVersion: nextVersionNum,
          status: existing.status === "BLOCKED" ? "BLOCKED" : "PUBLISHED",
          updatedBy: adminUser.email,
          versions: {
            create: {
              version: nextVersionNum,
              subject: targetVersion.subject,
              preheader: targetVersion.preheader,
              heading: targetVersion.heading,
              bodyMarkdown: targetVersion.bodyMarkdown,
              ctaLabel: targetVersion.ctaLabel,
              ctaUrlKey: targetVersion.ctaUrlKey,
              footerNote: targetVersion.footerNote,
              changeNote: `Restored from v${payload.version}`,
              publishedBy: adminUser.email,
            },
          },
        },
        include: { versions: { orderBy: { version: "desc" }, take: 20 } },
      });

      await recordAdminAudit({
        actorId: adminUser.id,
        actorEmail: adminUser.email,
        action: "EMAIL_TEMPLATE_RESTORED",
        entityType: "EmailTemplate",
        entityId: updated.id,
        afterJson: { restoredFrom: payload.version, activeVersion: nextVersionNum },
      });

      return NextResponse.json({ template: updated });
    }

    // SAVE_DRAFT or PUBLISH
    const allowedVariables = Array.isArray(existing.allowedVariables)
      ? (existing.allowedVariables as string[])
      : [];
    const requiredVariables = Array.isArray(existing.requiredVariables)
      ? (existing.requiredVariables as string[])
      : [];

    const validation = validateTemplateContent(
      {
        subject: payload.subject,
        preheader: payload.preheader,
        heading: payload.heading,
        bodyMarkdown: payload.bodyMarkdown,
        ctaLabel: payload.ctaLabel ?? null,
        ctaUrlKey: payload.ctaUrlKey ?? null,
        footerNote: payload.footerNote ?? null,
      },
      allowedVariables,
      requiredVariables,
      existing.isSecurityCritical
    );

    if (!validation.valid) {
      throw new ApiError(400, validation.errors.join(" "), "INVALID_TEMPLATE_CONTENT");
    }

    if (payload.mode === "PUBLISH" && existing.status === "BLOCKED") {
      throw new ApiError(
        400,
        "This template is blocked because its trigger workflow is not yet active. Save as Draft instead.",
        "TEMPLATE_BLOCKED"
      );
    }

    const nextVersionNum = (existing.versions[0]?.version ?? existing.activeVersion) + 1;
    const isPublish = payload.mode === "PUBLISH";

    const updated = await prisma.emailTemplate.update({
      where: { key },
      data: {
        subject: payload.subject,
        preheader: payload.preheader,
        heading: payload.heading,
        bodyMarkdown: payload.bodyMarkdown,
        ctaLabel: payload.ctaLabel || null,
        ctaUrlKey: payload.ctaUrlKey || null,
        footerNote: payload.footerNote || null,
        status: isPublish ? "PUBLISHED" : existing.status === "BLOCKED" ? "BLOCKED" : "DRAFT",
        ...(isPublish && {
          activeVersion: nextVersionNum,
          versions: {
            create: {
              version: nextVersionNum,
              subject: payload.subject,
              preheader: payload.preheader,
              heading: payload.heading,
              bodyMarkdown: payload.bodyMarkdown,
              ctaLabel: payload.ctaLabel || null,
              ctaUrlKey: payload.ctaUrlKey || null,
              footerNote: payload.footerNote || null,
              changeNote: payload.changeNote || "Published via Super Admin",
              publishedBy: adminUser.email,
            },
          },
        }),
        updatedBy: adminUser.email,
      },
      include: { versions: { orderBy: { version: "desc" }, take: 20 } },
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: isPublish ? "EMAIL_TEMPLATE_PUBLISHED" : "EMAIL_TEMPLATE_DRAFT_SAVED",
      entityType: "EmailTemplate",
      entityId: updated.id,
      beforeJson: { subject: existing.subject, activeVersion: existing.activeVersion },
      afterJson: { subject: updated.subject, activeVersion: updated.activeVersion, status: updated.status },
    });

    if (isPublish) {
      await createAdminNotification({
        type: "EMAIL_TEMPLATE_PUBLISHED",
        severity: "INFO",
        title: `Email template published: ${updated.name}`,
        message: `Version v${updated.activeVersion} published by ${adminUser.email}.`,
        href: `/admin/email-templates/${encodeURIComponent(updated.key)}`,
        dedupeKey: `template-pub:${updated.key}:v${updated.activeVersion}`,
      });
    }

    return NextResponse.json({ template: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
