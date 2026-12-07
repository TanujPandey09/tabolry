import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { ensureEmailTemplatesSeeded } from "@/lib/email-sync";
import { EMAIL_TEMPLATE_MAP } from "@/lib/email-catalog";
import { renderControlledTemplate, validateTemplateContent } from "@/lib/email-renderer";

const previewSchema = z.object({
  subject: z.string().trim().min(1).max(200),
  preheader: z.string().trim().max(260).default(""),
  heading: z.string().trim().min(1).max(200),
  bodyMarkdown: z.string().trim().min(1).max(8000),
  ctaLabel: z.string().trim().max(80).optional().nullable(),
  ctaUrlKey: z.string().trim().max(80).optional().nullable(),
  footerNote: z.string().trim().max(500).optional().nullable(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    await requireSuperAdmin();
    await ensureEmailTemplatesSeeded();
    const { key } = await params;

    const template = await prisma.emailTemplate.findUnique({ where: { key } });
    if (!template) throw new ApiError(404, "Email template not found", "NOT_FOUND");

    const content = previewSchema.parse(await request.json());
    const allowedVariables = Array.isArray(template.allowedVariables)
      ? (template.allowedVariables as string[])
      : [];
    const requiredVariables = Array.isArray(template.requiredVariables)
      ? (template.requiredVariables as string[])
      : [];

    const validation = validateTemplateContent(
      content,
      allowedVariables,
      requiredVariables,
      template.isSecurityCritical
    );

    const sampleData = EMAIL_TEMPLATE_MAP.get(key)?.sampleData ?? {};
    const rendered = renderControlledTemplate(content, sampleData, {
      includeFallbackUrl: template.isSecurityCritical,
    });

    return NextResponse.json({
      validation,
      rendered,
      sampleData,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
