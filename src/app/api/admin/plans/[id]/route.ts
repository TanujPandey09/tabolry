import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";
import { adminPlanSchema } from "@/lib/validators";
import { revalidatePlansCache } from "@/lib/menu-cache";

const patchPlanSchema = adminPlanSchema.partial().extend({
  reason: z.string().trim().max(400).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminUser = await requireSuperAdmin();
    const { id } = await params;

    const existing = await prisma.subscriptionPlan.findUnique({ where: { id } });
    if (!existing) {
      throw new ApiError(404, "Subscription plan not found.", "NOT_FOUND");
    }

    const body = await request.json();
    const data = patchPlanSchema.parse(body);

    const updated = await prisma.subscriptionPlan.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description || null }),
        ...(data.monthlyPrice !== undefined && { monthlyPrice: data.monthlyPrice }),
        ...(data.yearlyPrice !== undefined && { yearlyPrice: data.yearlyPrice }),
        ...(data.trialDays !== undefined && { trialDays: data.trialDays }),
        ...(data.maxRestaurants !== undefined && { maxRestaurants: data.maxRestaurants }),
        ...(data.maxTables !== undefined && { maxTables: data.maxTables }),
        ...(data.maxMenuItems !== undefined && { maxMenuItems: data.maxMenuItems }),
        ...(data.features !== undefined && { features: data.features }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "SUBSCRIPTION_PLAN_UPDATED",
      entityType: "SubscriptionPlan",
      entityId: existing.id,
      reason: data.reason ?? null,
      beforeJson: {
        name: existing.name,
        monthlyPrice: Number(existing.monthlyPrice),
        yearlyPrice: Number(existing.yearlyPrice),
        isActive: existing.isActive,
      },
      afterJson: {
        name: updated.name,
        monthlyPrice: Number(updated.monthlyPrice),
        yearlyPrice: Number(updated.yearlyPrice),
        isActive: updated.isActive,
      },
    });

    revalidatePlansCache();
    return NextResponse.json({
      plan: {
        ...updated,
        monthlyPrice: Number(updated.monthlyPrice),
        yearlyPrice: Number(updated.yearlyPrice),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
