import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";
import { ensureAutomationRulesSeeded } from "@/lib/email-sync";

const patchRuleSchema = z.object({
  key: z.string().trim().min(2).max(80),
  enabled: z.boolean(),
});

export async function GET(request: Request) {
  try {
    await requireSuperAdmin();
    await ensureAutomationRulesSeeded();

    const { searchParams } = new URL(request.url);
    const ruleKey = searchParams.get("ruleKey")?.trim();
    const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || "25") || 25));

    const runWhere = ruleKey && ruleKey !== "ALL" ? { ruleKey } : {};

    const [rules, runs, totalRuns, cronConfigured] = await Promise.all([
      prisma.emailAutomationRule.findMany({
        orderBy: [{ category: "asc" }, { key: "asc" }],
      }),
      prisma.emailAutomationRun.findMany({
        where: runWhere,
        orderBy: { executedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.emailAutomationRun.count({ where: runWhere }),
      Promise.resolve(Boolean(process.env.CRON_SECRET?.trim())),
    ]);

    return NextResponse.json({
      rules,
      runs,
      cronConfigured,
      pagination: {
        page,
        limit,
        totalCount: totalRuns,
        totalPages: Math.max(1, Math.ceil(totalRuns / limit)),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const adminUser = await requireSuperAdmin();
    await ensureAutomationRulesSeeded();

    const { key, enabled } = patchRuleSchema.parse(await request.json());
    const existing = await prisma.emailAutomationRule.findUnique({ where: { key } });
    if (!existing) throw new ApiError(404, "Automation rule not found", "NOT_FOUND");

    const updated = await prisma.emailAutomationRule.update({
      where: { key },
      data: {
        enabled,
        updatedBy: adminUser.email,
      },
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "EMAIL_AUTOMATION_TOGGLED",
      entityType: "EmailAutomationRule",
      entityId: updated.id,
      beforeJson: { enabled: existing.enabled },
      afterJson: { enabled: updated.enabled },
    });

    return NextResponse.json({ rule: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
