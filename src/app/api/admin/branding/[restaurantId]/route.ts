import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";
import { revalidateMenuCache } from "@/lib/menu-cache";

const DOMAIN_REGEX = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/;

const entitlementSchema = z.object({
  canRemoveAttribution: z.boolean(),
  canUseAdvancedQrTemplates: z.boolean(),
  canUseCustomFavicon: z.boolean(),
  canUseCustomDomain: z.boolean().optional().default(false),
  customDomain: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => v.replace(/^https?:\/\//, "").replace(/\/.*$/, ""))
    .refine((v) => v === "" || DOMAIN_REGEX.test(v), "Enter a valid hostname like menu.restaurant.com")
    .optional()
    .nullable(),
  qrTemplate: z.enum(["CLASSIC", "MODERN", "MINIMAL", "LUXURY"]).default("CLASSIC"),
  customQrHeading: z.string().trim().max(80).optional().nullable(),
  reason: z.string().trim().min(5, "Audit reason (min 5 chars) is required").max(400),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ restaurantId: string }> }
) {
  try {
    const adminUser = await requireSuperAdmin();
    const { restaurantId } = await params;

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: { entitlement: true },
    });
    if (!restaurant) throw new ApiError(404, "Restaurant not found", "NOT_FOUND");

    const data = entitlementSchema.parse(await request.json());

    const normalizedDomain = data.customDomain ? data.customDomain : null;
    const domainChanged = normalizedDomain !== (restaurant.entitlement?.customDomain ?? null);
    const nextDomainStatus = !normalizedDomain
      ? "UNCONFIGURED"
      : domainChanged
        ? "PENDING_DNS"
        : restaurant.entitlement?.customDomainStatus || "PENDING_DNS";

    const updated = await prisma.tenantEntitlement.upsert({
      where: { restaurantId },
      update: {
        canRemoveAttribution: data.canRemoveAttribution,
        canUseAdvancedQrTemplates: data.canUseAdvancedQrTemplates,
        canUseCustomFavicon: data.canUseCustomFavicon,
        canUseCustomDomain: data.canUseCustomDomain,
        customDomain: normalizedDomain,
        customDomainStatus: nextDomainStatus,
        ...(domainChanged ? { customDomainVerifiedAt: null, customDomainError: null } : {}),
        qrTemplate: data.qrTemplate,
        customQrHeading: data.customQrHeading || null,
        reason: data.reason,
        updatedBy: adminUser.email,
      },
      create: {
        restaurantId,
        canRemoveAttribution: data.canRemoveAttribution,
        canUseAdvancedQrTemplates: data.canUseAdvancedQrTemplates,
        canUseCustomFavicon: data.canUseCustomFavicon,
        canUseCustomDomain: data.canUseCustomDomain,
        customDomain: normalizedDomain,
        customDomainStatus: nextDomainStatus,
        qrTemplate: data.qrTemplate,
        customQrHeading: data.customQrHeading || null,
        reason: data.reason,
        updatedBy: adminUser.email,
      },
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "WHITE_LABEL_ENTITLEMENT_UPDATED",
      entityType: "TenantEntitlement",
      entityId: updated.id,
      restaurantId,
      reason: data.reason,
      beforeJson: restaurant.entitlement
        ? {
            canRemoveAttribution: restaurant.entitlement.canRemoveAttribution,
            canUseAdvancedQrTemplates: restaurant.entitlement.canUseAdvancedQrTemplates,
            qrTemplate: restaurant.entitlement.qrTemplate,
          }
        : null,
      afterJson: {
        canRemoveAttribution: updated.canRemoveAttribution,
        canUseAdvancedQrTemplates: updated.canUseAdvancedQrTemplates,
        qrTemplate: updated.qrTemplate,
      },
    });

    revalidateMenuCache(restaurant.slug);
    return NextResponse.json({ entitlement: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
